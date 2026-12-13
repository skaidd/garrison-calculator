using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Text;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

internal static class AppUpdate
{
    private const string Repository = "skaidd/garrison-calculator";
    private const string InstallCommand = "garrison.update.install:";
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
        Dictionary<string,object> pendingAsset = null;
        string pendingTag = null;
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
            bool automatic = command == "garrison.update.startup";
            bool install = pendingAsset != null && command == InstallCommand + pendingTag;
            if (busy || !(automatic || install || command == "garrison.update.check")) return;
            busy = true;
            report(install ? "正在准备下载…" : "正在检查 GitHub 正式版…");
            string stage = null;
            bool handedOff = false;
            try
            {
                using (var client = new UpdateClient())
                {
                    ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                    client.Headers[HttpRequestHeader.UserAgent] = "GarrisonCalculator/" + version;
                    var asset = pendingAsset;
                    if (!install)
                    {
                        pendingTag = null;
                        pendingAsset = asset = null;
                        client.Headers[HttpRequestHeader.Accept] = "application/vnd.github+json";
                        string notes = null;
                        string reason = null;
                        try
                        {
                            var data = await client.DownloadDataTaskAsync("https://api.github.com/repos/" + Repository + "/releases/latest");
                            var release = ParseRelease(data);
                            asset = FindUpdate(release, version, edition);
                            if (release.ContainsKey("body")) notes = release["body"] as string;
                        }
                        catch (WebException apiError)
                        {
                            if (form.IsDisposed) return;
                            reason = Describe(apiError);
                        }
                        if (reason != null)
                        {
                            report(reason + " 正在读取 GitHub 正式版校验清单…");
                            client.Headers.Remove(HttpRequestHeader.Accept);
                            try
                            {
                                var bytes = await client.DownloadDataTaskAsync("https://github.com/" + Repository + "/releases/latest/download/SHA256SUMS.txt");
                                asset = FromChecksums(bytes, version, edition);
                            }
                            catch (WebException downloadError)
                            {
                                throw new InvalidOperationException(reason + " 备用清单也无法获取。" + Describe(downloadError));
                            }
                        }
                        if (form.IsDisposed) return;
                        if (asset == null)
                        {
                            busy = false;
                            report("当前已是最新正式版。");
                            return;
                        }
                        string tag = ((string)asset["name"]).Split('-')[1];
                        if (String.IsNullOrWhiteSpace(notes)) notes = await FeedNotes(client, tag);
                        if (form.IsDisposed) return;
                        pendingTag = tag;
                        pendingAsset = asset;
                        busy = false;
                        core.PostWebMessageAsJson(Json.Serialize(new {
                            type = "garrison.update", version, busy, automatic, tag,
                            notes = notes == null ? "" : notes.Substring(0, Math.Min(notes.Length, 12000)),
                            status = "发现新版本 " + tag
                        }));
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
                report(error is WebException ? Describe((WebException)error) :
                    error is UnauthorizedAccessException ? "无写入权限，请将计算器放在可写目录。" :
                    error is IOException ? "无法写入更新文件，请检查磁盘空间和目录权限。" :
                    error is InvalidOperationException ? error.Message : "更新失败，请从 GitHub 正式发布页手动下载。");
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

    // The feed is for display only. Only validated metadata can select a download.
    private static async System.Threading.Tasks.Task<string> FeedNotes(UpdateClient client, string tag)
    {
        try
        {
            var data = await client.DownloadDataTaskAsync("https://github.com/" + Repository + "/releases.atom");
            var xml = new System.Xml.XmlDocument { XmlResolver = null };
            using (var stream = new MemoryStream(data))
            using (var reader = System.Xml.XmlReader.Create(stream, new System.Xml.XmlReaderSettings {
                DtdProcessing = System.Xml.DtdProcessing.Prohibit, XmlResolver = null, MaxCharactersInDocument = 2000000
            })) xml.Load(reader);
            foreach (System.Xml.XmlNode entry in xml.GetElementsByTagName("entry"))
            {
                var link = entry["link"];
                if (link == null || link.GetAttribute("href") != "https://github.com/" + Repository + "/releases/tag/" + tag || entry["content"] == null) continue;
                var html = Regex.Replace(entry["content"].InnerText, @"<li\b[^>]*>", "\n- ");
                return WebUtility.HtmlDecode(Regex.Replace(html, "<[^>]*>", ""));
            }
        }
        catch (WebException) { }
        catch (System.Xml.XmlException) { }
        return "";
    }

    private static string Describe(WebException e)
    {
        var r = e.Response as HttpWebResponse;
        if (r == null) return e.Status == WebExceptionStatus.Timeout ? "连接超时，请稍后重试。" : "无法连接 GitHub，请检查代理和网络。";
        int code = (int)r.StatusCode;
        if (code == 429 || (code == 403 && r.Headers["X-RateLimit-Remaining"] == "0"))
        {
            long time;
            if (long.TryParse(r.Headers["X-RateLimit-Reset"], out time) && time > 0 && time < 253402214400L)
                return "GitHub 请求限流，预计本地时间 " + DateTimeOffset.FromUnixTimeSeconds(time).ToLocalTime().ToString("MM-dd HH:mm:ss") + " 恢复。";
            return "GitHub 请求限流，请稍后重试。";
        }
        return code == 407 ? "代理需要身份验证。" : "GitHub 请求失败（HTTP " + code + "）。";
    }

    internal static Dictionary<string, object> ParseRelease(byte[] data)
    {
        try
        {
            var r = Json.DeserializeObject(new UTF8Encoding(false,true).GetString(data).TrimStart('\uFEFF')) as Dictionary<string,object>;
            if (r != null && r.ContainsKey("tag_name") && r.ContainsKey("draft") && r.ContainsKey("prerelease")
                && r.ContainsKey("assets") && r["assets"] is object[]) return r;
        }
        catch (ArgumentException) { }
        catch (InvalidOperationException) { }
        throw new InvalidOperationException("GitHub 返回的版本数据格式无效，已停止更新。");
    }

    internal static Dictionary<string,object> FromChecksums(byte[] data, string local, string edition)
    {
        string tag = null;
        var files = new Dictionary<string,object>();
        foreach (string row in Encoding.UTF8.GetString(data).TrimStart('\uFEFF').Split('\n'))
        {
            string line = row.Trim();
            if (line.Length == 0) continue;
            var m = Regex.Match(line, @"^([a-fA-F0-9]{64})[ \t]+\*?(GarrisonCalculator-(v[0-9]+\.[0-9]+\.[0-9]+)-(Setup|Calculator-Only)\.exe)\z");
            if (!m.Success || (tag != null && tag != m.Groups[3].Value) || files.ContainsKey(m.Groups[4].Value))
                throw new InvalidOperationException("正式版校验清单无效，已停止更新。");
            tag = m.Groups[3].Value;
            string name = m.Groups[2].Value;
            files.Add(m.Groups[4].Value, new Dictionary<string,object> {
                {"name",name},{"digest","sha256:" + m.Groups[1].Value},
                {"browser_download_url","https://github.com/" + Repository + "/releases/download/" + tag + "/" + name}
            });
        }
        if (!files.ContainsKey(edition)) throw new InvalidOperationException("清单缺少对应版本，已停止更新。");
        return FindUpdate(new Dictionary<string,object> {
            {"tag_name",tag},{"draft",false},{"prerelease",false},{"assets",new object[]{files[edition]}}
        },local,edition);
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
            var asset = entry as Dictionary<string, object>;
            if (asset == null || !asset.ContainsKey("name") || !asset.ContainsKey("browser_download_url")) continue;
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
