using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;

internal static class GameCapture
{
    private delegate bool VisitWindow(IntPtr window, IntPtr data);

    [StructLayout(LayoutKind.Sequential)]
    private struct NativeRect
    {
        internal int Left, Top, Right, Bottom;
        internal Rectangle ToRectangle() { return Rectangle.FromLTRB(Left, Top, Right, Bottom); }
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct NativePoint { internal int X, Y; }

    [DllImport("user32.dll")]
    private static extern bool EnumWindows(VisitWindow callback, IntPtr data);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetWindowText(IntPtr window, StringBuilder text, int count);
    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")]
    private static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")]
    private static extern bool ShowWindowAsync(IntPtr window, int command);
    [DllImport("user32.dll")]
    private static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]
    private static extern bool GetClientRect(IntPtr window, out NativeRect rectangle);
    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr window, out NativeRect rectangle);
    [DllImport("user32.dll")]
    private static extern bool PrintWindow(IntPtr window, IntPtr device, uint flags);
    [DllImport("user32.dll")]
    private static extern bool ClientToScreen(IntPtr window, ref NativePoint point);
    [DllImport("user32.dll")]
    private static extern IntPtr GetWindow(IntPtr window, uint command);
    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out int value, int count);

    private static IntPtr FindGame()
    {
        var game = IntPtr.Zero;
        bool multiple = false;
        EnumWindows(delegate(IntPtr window, IntPtr data)
        {
            var title = new StringBuilder(128);
            if (!IsWindowVisible(window) || GetWindowText(window, title, title.Capacity) == 0) return true;
            if (!string.Equals(title.ToString().Trim(), "明日方舟", StringComparison.Ordinal)) return true;
            if (game != IntPtr.Zero)
            {
                multiple = true;
                return false;
            }
            game = window;
            return true;
        }, IntPtr.Zero);
        if (multiple) throw new InvalidOperationException("找到了多个明日方舟窗口。请只保留要识别的那个窗口，再点重新识别。");
        if (game == IntPtr.Zero)
            throw new InvalidOperationException("找不到标题为「明日方舟」的窗口。请打开游戏并进入休整期；模拟器请使用单独的游戏窗口。");
        return game;
    }

    private static Rectangle ClientBounds(IntPtr game)
    {
        NativeRect client;
        var origin = new NativePoint();
        if (!GetClientRect(game, out client) || !ClientToScreen(game, ref origin))
            throw new InvalidOperationException("无法读取明日方舟窗口范围，请重新识别。");
        return new Rectangle(origin.X, origin.Y, client.Right, client.Bottom);
    }

    private static bool HasOverlay(IntPtr game, Rectangle bounds)
    {
        const uint previousWindow = 3;
        const int cloakedAttribute = 14;
        for (var other = GetWindow(game, previousWindow); other != IntPtr.Zero; other = GetWindow(other, previousWindow))
        {
            NativeRect rect;
            int cloaked;
            if (!IsWindowVisible(other) || IsIconic(other) || !GetWindowRect(other, out rect)) continue;
            if (!bounds.IntersectsWith(rect.ToRectangle())) continue;
            if (DwmGetWindowAttribute(other, cloakedAttribute, out cloaked, sizeof(int)) == 0 && cloaked != 0) continue;
            return true;
        }
        return false;
    }

    private static bool IsGameVisible(IntPtr game, Rectangle bounds)
    {
        return GetForegroundWindow() == game && !IsIconic(game) && ClientBounds(game) == bounds && !HasOverlay(game, bounds);
    }

    private static Task<string> directCapture;

    private static bool HasImage(Bitmap bitmap)
    {
        int bright = 0, darkest = 765, lightest = 0;
        for (int y = 1; y < 8; y++)
        {
            for (int x = 1; x < 12; x++)
            {
                Color pixel = bitmap.GetPixel(x * bitmap.Width / 12, y * bitmap.Height / 8);
                int light = pixel.R + pixel.G + pixel.B;
                if (light > 65) bright++;
                darkest = Math.Min(darkest, light);
                lightest = Math.Max(lightest, light);
            }
        }
        return bright >= 8 && lightest - darkest >= 55;
    }

    private static string Encode(Bitmap bitmap)
    {
        using (var image = new MemoryStream())
        {
            bitmap.Save(image, ImageFormat.Png);
            return Convert.ToBase64String(image.ToArray());
        }
    }

    private static string EncodePrintedClient(Bitmap bitmap)
    {
        // Some DPI-unaware renderers paint logical pixels into the top-left of a physical-size bitmap.
        int right = bitmap.Width - 1, bottom = bitmap.Height - 1;
        while (right > bitmap.Width / 2 && !HasPaintedColumn(bitmap, right)) right--;
        while (bottom > bitmap.Height / 2 && !HasPaintedRow(bitmap, bottom)) bottom--;
        double sx = (right + 1.0) / bitmap.Width, sy = (bottom + 1.0) / bitmap.Height;
        if (sx < 0.94 && sy < 0.94 && Math.Abs(sx - sy) < 0.035)
        {
            using (var client = bitmap.Clone(new Rectangle(0, 0, right + 1, bottom + 1), bitmap.PixelFormat))
                return Encode(client);
        }
        return Encode(bitmap);
    }

    private static bool HasPaintedColumn(Bitmap bitmap, int x)
    {
        for (int i = 1; i < 14; i++)
            if (bitmap.GetPixel(x, i * bitmap.Height / 14).ToArgb() != Color.Black.ToArgb()) return true;
        return false;
    }

    private static bool HasPaintedRow(Bitmap bitmap, int y)
    {
        for (int i = 1; i < 24; i++)
            if (bitmap.GetPixel(i * bitmap.Width / 24, y).ToArgb() != Color.Black.ToArgb()) return true;
        return false;
    }

    private static string CaptureClient(IntPtr game, Size size)
    {
        const uint clientOnly = 1;
        const uint renderFullContent = 2;
        using (var bitmap = new Bitmap(size.Width, size.Height, PixelFormat.Format24bppRgb))
        {
            bool painted;
            using (var graphics = Graphics.FromImage(bitmap))
            {
                IntPtr context = graphics.GetHdc();
                try { painted = PrintWindow(game, context, clientOnly | renderFullContent); }
                finally { graphics.ReleaseHdc(context); }
            }
            return painted && HasImage(bitmap) ? EncodePrintedClient(bitmap) : null;
        }
    }

    private static void ValidateSize(Rectangle bounds)
    {
        if (bounds.Width < 640 || bounds.Height < 360 || (long)bounds.Width * bounds.Height > 32000000)
            throw new InvalidOperationException("游戏画面过小或超出可处理大小，请调整窗口后重试。");
    }

    internal static async Task<string> Capture()
    {
        var game = FindGame();
        const int restoreWindow = 9;
        if (IsIconic(game))
        {
            ShowWindowAsync(game, restoreWindow);
            await Task.Delay(200);
        }
        Rectangle bounds = ClientBounds(game);
        ValidateSize(bounds);
        if (directCapture == null || directCapture.IsCompleted)
        {
            // PrintWindow can block if the target renderer is unresponsive.
            Size clientSize = bounds.Size;
            directCapture = Task.Run(() => CaptureClient(game, clientSize));
            if (await Task.WhenAny(directCapture, Task.Delay(900)) == directCapture)
            {
                var captured = await directCapture;
                if (captured != null) return captured;
            }
        }
        SetForegroundWindow(game);
        var watch = Stopwatch.StartNew();
        while (GetForegroundWindow() != game && watch.ElapsedMilliseconds < 4500)
            await Task.Delay(100);
        if (GetForegroundWindow() != game)
            throw new InvalidOperationException("游戏还没切到前台。点重新识别后，切到明日方舟窗口。");
        await Task.Delay(180);

        bounds = ClientBounds(game);
        ValidateSize(bounds);
        bool onOneScreen = Array.Exists(Screen.AllScreens, screen => screen.Bounds.Contains(bounds));
        if (!onOneScreen || !IsGameVisible(game, bounds))
            throw new InvalidOperationException("请把游戏完整放在同一块屏幕上，并移开遮挡游戏的悬浮窗。");
        using (var bitmap = new Bitmap(bounds.Width, bounds.Height, PixelFormat.Format24bppRgb))
        {
            using (var graphics = Graphics.FromImage(bitmap))
                graphics.CopyFromScreen(bounds.Location, Point.Empty, bounds.Size, CopyPixelOperation.SourceCopy);
            if (!IsGameVisible(game, bounds))
                throw new InvalidOperationException("截图时游戏窗口发生了变化，请重新识别。");
            if (!HasImage(bitmap))
                throw new InvalidOperationException("没有收到有效的游戏画面。请切换到窗口或无边框模式后重试。");
            return Encode(bitmap);
        }
    }
}
