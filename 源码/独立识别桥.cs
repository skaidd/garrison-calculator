using System;
using System.Diagnostics;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

// Launches only the calculator's bundled recognizer. No service, HTTP, token or third-party profile.
internal static class GarrisonCaptureBridge
{
    private const int ResultLimit = 12 * 1024 * 1024;
    internal static bool Available { get { return File.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "recognizer", "GarrisonRecognizer.exe")); } }
    internal static void Attach(Form form, CoreWebView2 core, string appAddress, bool prewarm)
    {
        var session = new RecognizerProcess();
        form.FormClosed += delegate { session.Dispose(); };
        if (prewarm)
            Task.Run(() => { try { session.Prepare(); } catch (IOException) { } catch (InvalidOperationException) { } catch (System.ComponentModel.Win32Exception) { } });
        bool busy = false;
        core.WebMessageReceived += async delegate(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (!String.Equals(e.Source, appAddress, StringComparison.Ordinal) || busy) return;
            string message;
            try { message = e.TryGetWebMessageAsString(); }
            catch (ArgumentException) { return; }
            catch (InvalidOperationException) { return; }
            const string prefix = "garrison.capture.v1:";
            if (message == null || !message.StartsWith(prefix, StringComparison.Ordinal) || message.Length > 160) return;
            string request = message.Substring(prefix.Length);
            string[] args;
            if (request == "image")
            {
                using (var dialog = new OpenFileDialog { Filter = "游戏截图 (*.png;*.jpg;*.jpeg)|*.png;*.jpg;*.jpeg", CheckFileExists = true })
                {
                    if (dialog.ShowDialog() != DialogResult.OK) { Reply(core, appAddress, Error("已取消选择截图。")); return; }
                    args = new[] { "image", dialog.FileName };
                }
            }
            else
            {
                if (!Regex.IsMatch(request, @"\A(?:auto|pc|mumu(?: [A-Za-z0-9._:-]{1,128})?)\z", RegexOptions.CultureInvariant)) return;
                args = request.Split(' ');
            }
            busy = true;
            Dictionary<string, object> reply;
            try { reply = await Task.Run(() => session.Run(args)); }
            catch (Exception ex)
            {
                reply = Error(ex is IOException || ex is InvalidOperationException ? ex.Message :
                    "无法启动独立识别组件。请从完整发布目录运行计算器。");
            }
            finally { busy = false; }
            Reply(core, appAddress, reply);
        };
    }
    private static Dictionary<string, object> Error(string message)
    { return new Dictionary<string, object> { { "error", message } }; }
    private static JavaScriptSerializer Json()
    { return new JavaScriptSerializer { MaxJsonLength = ResultLimit, RecursionLimit = 32 }; }
    private static void Reply(CoreWebView2 core, string address, Dictionary<string, object> reply)
    {
        reply["type"] = "garrison.capture-result.v1";
        try
        {
            if (String.Equals(core.Source, address, StringComparison.Ordinal))
                core.PostWebMessageAsJson(Json().Serialize(reply));
        }
        catch (InvalidOperationException) { }
    }
    private sealed class RecognizerProcess : IDisposable
    {
        private readonly object gate = new object();
        private Process process;
        private StreamWriter input;
        private bool disposed;

        internal void Prepare() { GetProcess(); }

        private Process GetProcess()
        {
            lock (gate)
            {
                if (disposed) throw new InvalidOperationException("识别组件已关闭。");
                if (process != null && !process.HasExited) return process;
                Stop();
                var directory = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "recognizer");
                var exe = Path.Combine(directory, "GarrisonRecognizer.exe");
                if (!File.Exists(exe)) throw new IOException("没有找到独立识别组件。");
                var config = new ProcessStartInfo(exe, "serve")
                {
                    WorkingDirectory = directory, UseShellExecute = false, CreateNoWindow = true,
                    RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true,
                    StandardOutputEncoding = Encoding.UTF8
                };
                process = Process.Start(config);
                if (process == null) throw new IOException("独立识别组件未启动。");
                process.BeginErrorReadLine();
                input = new StreamWriter(process.StandardInput.BaseStream, new UTF8Encoding(false)) { AutoFlush = true };
                return process;
            }
        }

        internal Dictionary<string, object> Run(string[] args)
        {
            var worker = GetProcess();
            try
            {
                input.WriteLine(Json().Serialize(args));
                var result = Task.Run(() => ReadResult(worker.StandardOutput));
                if (!result.Wait(55000))
                {
                    lock (gate) Stop();
                    return Error("独立识别超时。请检查游戏来源和休整棋盘，原阵容未改动。");
                }
                return result.Result;
            }
            catch (Exception ex)
            {
                if (!(ex is IOException || ex is InvalidOperationException || ex is AggregateException)) throw;
                lock (gate) Stop();
                return Error("识别组件连接中断，请再次点击识别。");
            }
        }

        private static Dictionary<string, object> ReadResult(StreamReader reader)
        {
            const string prefix = "@garrison:";
            string line;
            while ((line = reader.ReadLine()) != null)
            {
                if (line.Length > ResultLimit + prefix.Length) throw new IOException("识别结果过大。");
                if (!line.StartsWith(prefix, StringComparison.Ordinal)) continue;
                var reply = Json().Deserialize<Dictionary<string, object>>(line.Substring(prefix.Length));
                if (reply != null && (reply.ContainsKey("error") || reply.ContainsKey("field"))) return reply;
                break;
            }
            throw new IOException("没有收到有效的棋盘数据。");
        }

        private void Stop()
        {
            if (process == null) return;
            try { if (!process.HasExited) process.Kill(); }
            catch (InvalidOperationException) { }
            catch (System.ComponentModel.Win32Exception) { }
            try { if (input != null) input.Dispose(); }
            catch (IOException) { }
            process.Dispose();
            input = null;
            process = null;
        }

        public void Dispose()
        {
            lock (gate)
            {
                disposed = true;
                Stop();
            }
        }
    }
}
