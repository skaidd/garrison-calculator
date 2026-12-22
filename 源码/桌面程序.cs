using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class Program
{
    private const string AppName = "卫戍协议战斗叠层计算器";

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr LoadLibrary(string fileName);

    [DllImport("user32.dll")]
    private static extern uint GetDpiForWindow(IntPtr hwnd);

    [DllImport("user32.dll")]
    private static extern IntPtr GetWindowDpiAwarenessContext(IntPtr hwnd);

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool AreDpiAwarenessContextsEqual(IntPtr first, IntPtr second);

    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length == 5 && args[0] == "--apply-update") return AppUpdate.Apply(args);
        bool verify = args.Length == 1 && args[0] == "--verify";
        try
        {
            string cache = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "GarrisonCalculator");
            string web = Path.Combine(cache, "content", ResourceHash("app.html"));
            string sdk = Path.Combine(cache, "webview2", ResourceHash("WebView2Loader.dll"));
            string core = Materialize(sdk, "Microsoft.Web.WebView2.Core.dll");
            string forms = Materialize(sdk, "Microsoft.Web.WebView2.WinForms.dll");
            string loader = Materialize(sdk, "WebView2Loader.dll");
            Materialize(web, "app.html");

            AppDomain.CurrentDomain.AssemblyResolve += delegate(object sender, ResolveEventArgs e)
            {
                string name = new AssemblyName(e.Name).Name;
                if (name == "Microsoft.Web.WebView2.Core") return Assembly.LoadFrom(core);
                if (name == "Microsoft.Web.WebView2.WinForms") return Assembly.LoadFrom(forms);
                return null;
            };
            if (LoadLibrary(loader) == IntPtr.Zero)
                throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            return RunApp(web, Path.Combine(cache, "profile"), Path.Combine(cache, "window-size.txt"), verify);
        }
        catch (Exception error)
        {
            if (!verify) MessageBox.Show(error.Message, AppName, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static Stream OpenResource(string name)
    {
        Stream data = typeof(Program).Assembly.GetManifestResourceStream(name);
        if (data == null) throw new InvalidDataException("程序资源缺失：" + name);
        return data;
    }

    private static string ResourceHash(string name)
    {
        using (var sha = SHA256.Create())
        using (var resource = OpenResource(name))
            return BitConverter.ToString(sha.ComputeHash(resource)).Replace("-", "");
    }

    private static string Materialize(string directory, string name)
    {
        Directory.CreateDirectory(directory);
        string path = Path.Combine(directory, name);
        if (File.Exists(path)) return path;
        string temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            using (Stream resource = OpenResource(name))
            using (var file = new FileStream(temporary, FileMode.CreateNew))
                resource.CopyTo(file);
            try { File.Move(temporary, path); }
            catch (IOException) { if (!File.Exists(path)) throw; }
        }
        finally
        {
            File.Delete(temporary);
        }
        return path;
    }

    private static Size ReadWindowSize(string path, out bool maximized)
    {
        maximized = false;
        try
        {
            string[] values = File.ReadAllText(path).Split(',');
            int width, height;
            if (values.Length == 3 && int.TryParse(values[0], out width) &&
                int.TryParse(values[1], out height) && width >= 320 && width <= 16384 &&
                height >= 240 && height <= 16384)
            {
                maximized = values[2] == "1";
                return new Size(width, height);
            }
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
        return new Size(1260, 820);
    }

    private static void SaveWindowSize(string path, Size size, bool maximized)
    {
        string temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            File.WriteAllText(temporary, string.Format(CultureInfo.InvariantCulture,
                "{0},{1},{2}", size.Width, size.Height, maximized ? 1 : 0));
            if (File.Exists(path)) File.Replace(temporary, path, null);
            else File.Move(temporary, path);
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
        finally
        {
            try { File.Delete(temporary); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
        }
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    private static int RunApp(string web, string profile, string windowSettings, bool verify)
    {
        const string host = "garrison-calculator.local";
        string address = "https://" + host + "/app.html";
        int exitCode = 1;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        using (var iconResource = OpenResource("app.ico"))
        using (var icon = new Icon(iconResource))
        using (var form = new Form())
        using (var surface = new WebView2())
        {
            form.Text = AppName;
            form.Icon = icon;
            bool startMaximized;
            Size savedSize = ReadWindowSize(windowSettings, out startMaximized);
            Size normalSize = savedSize;
            bool lastMaximized = startMaximized;
            bool trackWindow = false, mini=false;
            form.ClientSize = savedSize;
            form.MinimumSize = new Size(520, 440);
            form.StartPosition = FormStartPosition.CenterScreen;
            form.AutoScaleMode = AutoScaleMode.Dpi;
            if (verify)
            {
                form.ShowInTaskbar = false;
                form.Opacity = 0;
            }
            surface.Dock = DockStyle.Fill;
            form.Controls.Add(surface);
            form.ClientSizeChanged += delegate
            {
                if (mini || !trackWindow || form.WindowState == FormWindowState.Minimized) return;
                lastMaximized = form.WindowState == FormWindowState.Maximized;
                if (lastMaximized) return;
                double scale = Math.Max(1, GetDpiForWindow(form.Handle) / 96.0);
                normalSize = new Size(
                    (int)Math.Round(form.ClientSize.Width / scale),
                    (int)Math.Round(form.ClientSize.Height / scale));
            };
            form.FormClosed += delegate
            {
                if (trackWindow && !verify) SaveWindowSize(windowSettings, normalSize, lastMaximized);
            };
            form.Shown += async delegate
            {
                try
                {
                    double scale = Math.Max(1, GetDpiForWindow(form.Handle) / 96.0);
                    Rectangle work = Screen.FromControl(form).WorkingArea;
                    int borderWidth = form.Width - form.ClientSize.Width;
                    int borderHeight = form.Height - form.ClientSize.Height;
                    form.ClientSize = new Size(
                        Math.Min((int)Math.Round(savedSize.Width * scale), work.Width - borderWidth),
                        Math.Min((int)Math.Round(savedSize.Height * scale), work.Height - borderHeight));
                    form.Left = work.Left + Math.Max(0, (work.Width - form.Width) / 2);
                    form.Top = work.Top + Math.Max(0, (work.Height - form.Height) / 2);
                    trackWindow = true;
                    if (startMaximized) form.WindowState = FormWindowState.Maximized;
                    var environment = await CoreWebView2Environment.CreateAsync(null, profile);
                    await surface.EnsureCoreWebView2Async(environment);
                    var core = surface.CoreWebView2;
                    if (GarrisonCaptureBridge.Available)
                    {
                        GarrisonCaptureBridge.Attach(form, core, address, !verify);
                        await core.AddScriptToExecuteOnDocumentCreatedAsync("window.garrisonStandaloneCapture = true;");
                    }
                    core.SetVirtualHostNameToFolderMapping(host, web, CoreWebView2HostResourceAccessKind.DenyCors);
                    core.NavigationStarting += delegate(object sender, CoreWebView2NavigationStartingEventArgs e)
                    {
                        if (e.Uri == address) return;
                        e.Cancel = true;
                        if (e.IsUserInitiated) OpenLink(e.Uri);
                    };
                    core.NewWindowRequested += delegate(object sender, CoreWebView2NewWindowRequestedEventArgs e)
                    {
                        e.Handled = true;
                        if (e.IsUserInitiated) OpenLink(e.Uri);
                    };
                    if (!verify) AppUpdate.Attach(form, core, address);
                    bool pinned = false, wasMax = false;
                    Rectangle previous = form.Bounds;
                    Size regularMinimum = form.MinimumSize;
                    Action<bool> setMini = enable =>
                    {
                        if (enable == mini) return;
                        if (enable)
                        {
                            previous = form.WindowState == FormWindowState.Normal ? form.Bounds : form.RestoreBounds;
                            wasMax = form.WindowState == FormWindowState.Maximized;
                            mini = true;
                            form.WindowState = FormWindowState.Normal;
                            var area = Screen.FromControl(form).WorkingArea;
                            double dpi = Math.Max(1, GetDpiForWindow(form.Handle) / 96.0);
                            form.MinimumSize = new Size((int)(310*dpi),(int)(164*dpi));
                            form.ClientSize = new Size((int)(370*dpi),Math.Min((int)(460*dpi),area.Height-(int)(58*dpi)));
                            form.Location = new Point(area.Right-form.Width-12,area.Top+12);
                        }
                        else
                        {
                            form.WindowState = FormWindowState.Normal;
                            form.MinimumSize = regularMinimum;
                            form.Bounds = previous;
                            if (wasMax) form.WindowState = FormWindowState.Maximized;
                            mini = false;
                        }
                        form.TopMost = mini || pinned;
                    };
                    core.WebMessageReceived += delegate(object sender, CoreWebView2WebMessageReceivedEventArgs e)
                    {
                        if (e.Source != address) return;
                        string cmd;
                        try { cmd=e.TryGetWebMessageAsString(); } catch(ArgumentException){return;}
                        if(cmd=="window.pin") { pinned=!pinned; form.TopMost=mini||pinned; }
                        else if(cmd=="window.mini") setMini(!mini);
                        else return;
                        core.PostWebMessageAsString("window.state:"+(mini?"1":"0")+(pinned?"1":"0"));
                    };
                    bool captureInProgress = false;
                    core.WebMessageReceived += async delegate(object sender, CoreWebView2WebMessageReceivedEventArgs e)
                    {
                        if (e.Source != address || captureInProgress) return;
                        string command;
                        try { command = e.TryGetWebMessageAsString(); }
                        catch (ArgumentException) { return; }
                        if (command != "capture-game-window") return;

                        captureInProgress = true;
                        string result;
                        try
                        {
                            result = "game-capture-ok:" + await GameCapture.Capture();
                        }
                        catch (InvalidOperationException error) { result = "game-capture-error:" + error.Message; }
                        catch (Exception) { result = "game-capture-error:Windows 未能截取游戏画面，请重试。"; }
                        finally { captureInProgress = false; }
                        if (form.IsDisposed) return;
                        form.Activate();
                        core.PostWebMessageAsString(result);
                    };
                    if (verify)
                    {
                        core.NavigationCompleted += async delegate(object sender, CoreWebView2NavigationCompletedEventArgs e)
                        {
                            try
                            {
                                if (e.IsSuccess && AreDpiAwarenessContextsEqual(
                                    GetWindowDpiAwarenessContext(form.Handle), new IntPtr(-4)))
                                {
                                    string expectedScale = (GetDpiForWindow(form.Handle) / 96.0)
                                        .ToString(CultureInfo.InvariantCulture);
                                    string result = await core.ExecuteScriptAsync(@"(() => {
                                        if (catalog.length !== 144 || board.length !== 0) return false;
                                        if (Math.abs(window.devicePixelRatio - " + expectedScale + @") > 0.01) return false;
                                        const search = value => {
                                            $('query').value = value;
                                            $('query').dispatchEvent(new Event('input'));
                                            return Array.from($('pool').querySelectorAll('.pick'), pick => byId.get(pick.dataset.id));
                                        };
                                        const matches = search('z');
                                        if (!matches.some(role => role.name === '斥罪') ||
                                            matches.length !== catalog.filter(role => role.pinyin?.includes('z')).length ||
                                            !matches.every(role => role.pinyin?.includes('z'))) return false;
                                        if (search('FALIN')[0]?.name !== '华法琳' ||
                                            search('华法琳')[0]?.name !== '华法琳' ||
                                            search('ff0').length !== 0 ||
                                            search('').length !== catalog.length) return false;
                                        if ($('allBonds').checked || $('trialPhase').value !== 'round' ||
                                            $('gainCenter').value !== '1' ||
                                            Object.keys(globalThis.embeddedEquipmentIcons).length !== 70) return false;
                                        $('trialPhase').value = 'battle';
                                        $('allBonds').checked = true;
                                        $('allBonds').dispatchEvent(new Event('change'));
                                        for (const [id,x,y,d] of [['char_332_archet',3,2,0],['char_171_bldsk',2,2,0],['char_1037_amiya3',3,1,1]]) {
                                            place({id}, document.querySelector('.tile[data-x=""'+x+'""][data-y=""'+y+'""]'));
                                            finish(d);
                                        }
                                        const sum = document.querySelector('[data-name=""精准""] .card p');
                                        return board.length === 3 && sum?.textContent.endsWith('= 14');
                                    })()");
                                    string testSettings = windowSettings + ".verify-" + Guid.NewGuid().ToString("N");
                                    try
                                    {
                                        form.WindowState = FormWindowState.Normal;
                                        form.ClientSize = new Size(720, 520);
                                        Size resized = normalSize;
                                        setMini(true);
                                        if (!form.TopMost || form.ClientSize.Width >= 720 && scale < 1.5) result="false";
                                        setMini(false);
                                        if (form.TopMost || form.ClientSize.Width != 720) result="false";
                                        SaveWindowSize(testSettings, normalSize, lastMaximized);
                                        bool storedMaximized;
                                        Size restored = ReadWindowSize(testSettings, out storedMaximized);
                                        form.WindowState = FormWindowState.Maximized;
                                        SaveWindowSize(testSettings, normalSize, lastMaximized);
                                        bool restoresMaximized;
                                        Size restoredNormal = ReadWindowSize(testSettings, out restoresMaximized);
                                        exitCode = result == "true" && restored == resized &&
                                            !storedMaximized && restoresMaximized && restoredNormal == resized ? 0 : 2;
                                    }
                                    finally { File.Delete(testSettings); }
                                }
                            }
                            finally { form.Close(); }
                        };
                    }
                    core.Navigate(address);
                    if (!verify) exitCode = 0;
                }
                catch (WebView2RuntimeNotFoundException)
                {
                    if (!verify) MessageBox.Show(form, "需要 Microsoft Edge WebView2 Runtime。安装后请重新打开计算器。", AppName);
                    form.Close();
                }
                catch (Exception error)
                {
                    if (!verify) MessageBox.Show(form, error.Message, AppName);
                    form.Close();
                }
            };
            Application.Run(form);
        }
        return exitCode;
    }

    private static void OpenLink(string address)
    {
        Uri uri;
        if (Uri.TryCreate(address, UriKind.Absolute, out uri) &&
            (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp))
        {
            try { Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true }); }
            catch (System.ComponentModel.Win32Exception error) { MessageBox.Show(error.Message, AppName); }
        }
    }
}
