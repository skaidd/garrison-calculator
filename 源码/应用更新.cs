using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

internal static class AppUpdate
{
    private const string Repository = "skaidd/garrison-calculator";
    private const string CheckCommand = "garrison.update.check:";
    private static readonly JavaScriptSerializer Json = new JavaScriptSerializer();

    private sealed class UpdateClient : WebClient
    {
        protected override WebRequest GetWebRequest(Uri address)
        {
            var request = base.GetWebRequest(address);
            request.Timeout = 20000;
            var http = request as HttpWebRequest;
            if (http != null) http.ReadWriteTimeout = 30000;
            return request;
        }
    }

    internal static void Attach(Form form, CoreWebView2 core, string address)
    {
        var assembly = Assembly.GetExecutingAssembly();
        var version = assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>().InformationalVersion;
        var edition = assembly.GetCustomAttribute<AssemblyConfigurationAttribute>().Configuration;
        bool busy = false;
        Action<string> report = status =>
        {
            if (!form.IsDisposed)
                core.PostWebMessageAsJson(Json.Serialize(new { type = "garrison.update", version, status, busy }));
        };
        core.WebMessageReceived += async (sender, args) =>
        {
            if (args.Source != address) return;
            string command;
            try { command = args.TryGetWebMessageAsString(); }
            catch (ArgumentException) { return; }
            if (command == "garrison.update.version") { report(null); return; }
            if (busy || !command.StartsWith(CheckCommand, StringComparison.Ordinal)) return;

            busy = true;
            report("正在检查 GitHub 正式版…");
            string stage = null;
            bool handedOff = false;
            try
            {
                using (var client = new UpdateClient())
                {
                    string proxy = command.Substring(CheckCommand.Length).Trim();
                    if (proxy.Length > 0)
                    {
                        Uri endpoint;
                        if (proxy.Length > 300 || !Uri.TryCreate(proxy, UriKind.Absolute, out endpoint)
                            || endpoint.Scheme != Uri.UriSchemeHttp || endpoint.Port < 1 || endpoint.UserInfo.Length != 0
                            || endpoint.PathAndQuery != "/" || endpoint.Fragment.Length != 0)
                            throw new InvalidOperationException("请填写 HTTP 代理地址，例如 http://127.0.0.1:7890。");
                        client.Proxy = new WebProxy(endpoint);
                    }
                    ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                    client.Headers[HttpRequestHeader.UserAgent] = "GarrisonCalculator/" + version;
                    client.Headers[HttpRequestHeader.Accept] = "application/vnd.github+json";
                    string metadata = await client.DownloadStringTaskAsync("https://api.github.com/repos/" + Repository + "/releases/latest");
                    if (form.IsDisposed) return;
                    var release = Json.DeserializeObject(metadata) as Dictionary<string, object>;
                    var asset = FindUpdate(release, version, edition);
                    if (asset == null)
                    {
                        busy = false;
                        report("当前已是最新正式版。");
                        return;
                    }

                    string fileName = (string)asset["name"];
                    string digest = (string)asset["digest"];
                    stage = Path.Combine(Path.GetTempPath(), "GarrisonCalculator-" + Guid.NewGuid().ToString("N"));
                    Directory.CreateDirectory(stage);
                    string payload = Path.Combine(stage, fileName);
                    report("发现新版，正在下载 " + fileName + "…");
                    client.Headers.Clear();
                    client.Headers[HttpRequestHeader.UserAgent] = "GarrisonCalculator/" + version;
                    int lastPercent = -1;
                    client.DownloadProgressChanged += (o, progress) =>
                    {
                        if (progress.ProgressPercentage == lastPercent) return;
                        lastPercent = progress.ProgressPercentage;
                        report("正在下载更新 " + lastPercent + "%…");
                    };
                    await client.DownloadFileTaskAsync(new Uri((string)asset["browser_download_url"]), payload);
                    if (form.IsDisposed) return;
                    report("正在校验更新文件…");
                    bool verified = await System.Threading.Tasks.Task.Run(() => VerifyPayload(payload, digest));
                    if (!verified) throw new InvalidOperationException("更新文件的 SHA-256 校验失败，请重试。");
                    if (form.IsDisposed) return;

                    string target = Application.ExecutablePath;
                    if (edition == "Calculator-Only")
                    {
                        // Check whether the EXE can be replaced before closing the calculator.
                        string probe = Path.Combine(Path.GetDirectoryName(target), ".garrison-" + Guid.NewGuid().ToString("N"));
                        using (File.Create(probe, 1, FileOptions.DeleteOnClose)) { }
                    }
                    string helper = Path.Combine(stage, "GarrisonUpdate.exe");
                    File.Copy(target, helper);
                    string parameters = "--apply-update " + edition + " " + Process.GetCurrentProcess().Id
                        + " " + Quote(target) + " " + Quote(payload);
                    using (Process process = Process.Start(new ProcessStartInfo(helper, parameters) { UseShellExecute = false }))
                    {
                        if (process == null) throw new InvalidOperationException("无法启动更新程序。");
                    }
                    handedOff = true;
                    form.Close();
                }
            }
            catch (Exception error)
            {
                busy = false;
                report(error is InvalidOperationException ? error.Message : "更新失败。请检查代理、网络或安装目录权限后重试。");
            }
            finally
            {
                if (!handedOff && stage != null)
                {
                    foreach (string file in Directory.GetFiles(stage)) TryDelete(file);
                    try { Directory.Delete(stage); } catch (IOException) { } catch (UnauthorizedAccessException) { }
                }
            }
        };
    }

    internal static Dictionary<string, object> FindUpdate(Dictionary<string, object> release, string localVersion, string edition)
    {
        const string versionPattern = @"^v[0-9]+\.[0-9]+\.[0-9]+$";
        var tag = release == null ? null : release["tag_name"] as string;
        Version remote;
        if (tag == null || !Regex.IsMatch(tag, versionPattern) || !Version.TryParse(tag.Substring(1), out remote)
            || !Equals(release["draft"], false) || !Equals(release["prerelease"], false))
            throw new InvalidOperationException("GitHub 返回的正式版本信息不可用。");
        if (remote <= new Version(localVersion)) return null;

        string name = "GarrisonCalculator-" + tag + "-" + edition + ".exe";
        string url = "https://github.com/" + Repository + "/releases/download/" + tag + "/" + name;
        foreach (var entry in (object[])release["assets"])
        {
            var asset = (Dictionary<string, object>)entry;
            object digest;
            if (Equals(asset["name"], name) && Equals(asset["browser_download_url"], url)
                && asset.TryGetValue("digest", out digest) && digest is string
                && Regex.IsMatch((string)digest, @"^sha256:[a-fA-F0-9]{64}\z"))
                return asset;
        }
        throw new InvalidOperationException("新版缺少当前安装类型的 EXE 或 SHA-256 校验值。");
    }

    internal static bool VerifyPayload(string path, string digest)
    {
        using (var sha = SHA256.Create())
        using (var input = File.OpenRead(path))
        {
            string hash = BitConverter.ToString(sha.ComputeHash(input)).Replace("-", "");
            return string.Equals("sha256:" + hash, digest, StringComparison.OrdinalIgnoreCase);
        }
    }

    internal static int Apply(string[] args)
    {
        string edition = args[1], target = args[3], payload = args[4];
        string incoming = null, backup = null;
        bool replaced = false;
        try
        {
            try
            {
                using (Process parent = Process.GetProcessById(int.Parse(args[2])))
                {
                    if (!parent.WaitForExit(30000)) throw new InvalidOperationException("旧版计算器尚未关闭，请退出后重试。");
                }
            }
            catch (ArgumentException) { } // The calculator may already have exited.

            if (edition == "Setup")
            {
                string flags = "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /SP- /DIR=" + Quote(Path.GetDirectoryName(target));
                using (Process installer = Process.Start(new ProcessStartInfo(payload, flags) { UseShellExecute = false }))
                {
                    installer.WaitForExit();
                    if (installer.ExitCode != 0) throw new InvalidOperationException("安装程序退出，错误代码 " + installer.ExitCode + "。");
                }
            }
            else if (edition == "Calculator-Only")
            {
                string suffix = ".update-" + Guid.NewGuid().ToString("N");
                incoming = target + suffix;
                backup = incoming + ".backup";
                File.Copy(payload, incoming);
                File.Replace(incoming, target, backup);
                replaced = true;
            }
            else throw new InvalidOperationException("无法识别当前安装类型。");

            using (Process app = Process.Start(new ProcessStartInfo(target) { UseShellExecute = false }))
                if (app == null) throw new InvalidOperationException("无法重新打开计算器。");
            TryDelete(backup);
            TryDelete(payload);
            return 0;
        }
        catch (Exception error)
        {
            if (replaced)
            {
                try { File.Replace(backup, target, null); }
                catch (IOException) { } catch (UnauthorizedAccessException) { }
            }
            MessageBox.Show(error.Message, "计算器更新未完成", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
        finally { TryDelete(incoming); }
    }

    private static string Quote(string value) { return "\"" + value + "\""; }

    private static void TryDelete(string path)
    {
        if (path == null) return;
        try { File.Delete(path); } catch (IOException) { } catch (UnauthorizedAccessException) { }
    }
}
