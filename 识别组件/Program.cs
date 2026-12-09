// Recognizer adapter for LBEILC/StrongholdAssistant v1.3.15.
// The reused upstream Core and recognition initialization are credited in NOTICE.
using System.Drawing;
using System.Diagnostics;
using System.Text;
using System.Text.Json;
using ASPAssistant.Core.Data;
using ASPAssistant.Core.GameModes.GarrisonProtocol;
using ASPAssistant.Core.Models;
using ASPAssistant.Core.Placement;
using ASPAssistant.Core.Services;

var json = new JsonSerializerOptions(JsonSerializerDefaults.Web);
Console.InputEncoding = new UTF8Encoding(false);
Console.OutputEncoding = new UTF8Encoding(false);
using var session = new RecognitionSession(Path.Combine(AppContext.BaseDirectory, "data"));
if (args is ["serve"])
{
    try { await session.Prepare(); }
    catch { /* Leave the normal request path to report missing or invalid resources. */ }
    string? request;
    while ((request = await Console.In.ReadLineAsync()) != null)
    {
        (int Code, string Result) response;
        try { response = await Recognize(JsonSerializer.Deserialize<string[]>(request, json) ?? [], session); }
        catch (JsonException) { response = (1, JsonSerializer.Serialize(new { error = "识别请求无效。" }, json)); }
        Console.WriteLine("@garrison:" + response.Result);
        await Console.Out.FlushAsync();
    }
    return 0;
}
var reply = await Recognize(args, session);
Console.WriteLine(reply.Result);
return reply.Code;

async Task<(int Code, string Result)> Recognize(string[] args, RecognitionSession session)
{
    byte[]? fallbackFrame = null;
    object? detectedTheme = null;
    var timing = Stopwatch.StartNew();
    void Checkpoint(string stage)
    {
        if (Environment.GetEnvironmentVariable("GARRISON_TIMING") == "1")
        {
            Console.Error.WriteLine($"[GarrisonTiming] {stage}: {timing.Elapsed.TotalMilliseconds:F1} ms");
            timing.Restart();
        }
    }
    try
    {
        if (!OperatingSystem.IsWindows()) throw new InvalidOperationException("识别组件需要 Windows x64。");
        string mode = args.Length == 0 ? "auto" : args[0];
        bool themeProbe = mode == "theme-image";
        if (mode is not ("auto" or "pc" or "mumu" or "image" or "theme-image")
            || (mode is "auto" or "pc") && args.Length > 1 || mode == "mumu" && args.Length > 2
            || (mode == "image" || themeProbe) && args.Length != 2)
            throw new InvalidOperationException("识别来源无效。");
        string data = session.DataDirectory;

        byte[] frame;
        var connection = session.Connection;
        var capture = session.Capture;
        if (mode == "image" || themeProbe)
        {
            if (new FileInfo(args[1]).Length > 20 * 1024 * 1024)
                throw new InvalidOperationException("截图不能超过 20 MB。");
            frame = await File.ReadAllBytesAsync(args[1]);
        }
        else
        {
            // Settings only pass an optional emulator serial, never ADB commands or an address.
            string serial = args.Length == 2 ? args[1] : "";
            if (serial.Length > 128 || serial.Any(c => !char.IsAsciiLetterOrDigit(c) && c is not (':' or '.' or '_' or '-')))
                throw new InvalidOperationException("模拟器实例编号格式不正确。");
            connection.Configure(mode, serial);
            connection.FindGameWindow();
            // For PC prefer a capture of the game window; the upstream fallback runs
            // only while the game itself is foreground, never while another window is.
            frame = (mode == "pc" ? capture.CaptureWindowScreen() ?? capture.CaptureBitBltScreen()
                : capture.CaptureScreen()) ?? throw new InvalidOperationException(connection.State.Problem ??
                    (mode == "pc" ? "无法取得明日方舟 PC 窗口画面。请进入休整棋盘、保持窗口未最小化，再试一次。"
                    : "无法取得 MuMu 画面。请在 MuMu 开启本机 ADB 调试、进入休整棋盘，再试一次。"));
        }

        Checkpoint("capture/load");
        if (!themeProbe && session.PreviousMode == mode && session.PreviousFrame != null &&
            frame.AsSpan().SequenceEqual(session.PreviousFrame))
        {
            Checkpoint("exact frame match");
            return (0, session.PreviousResult!);
        }
        if (!themeProbe && frame.Length <= 8 * 1024 * 1024) fallbackFrame = frame;
        using var frameStream = new MemoryStream(frame, writable: false);
        using var bitmap = new Bitmap(frameStream);
        if (bitmap.Width < 900 || bitmap.Height < 500 || bitmap.Width > 7680 || bitmap.Height > 4320
            || bitmap.Width / (double)bitmap.Height is < 1.45 or > 1.83)
            throw new InvalidOperationException("请使用完整的 3:2 到 16:9 游戏画面。");

        // Uses the current frame's HUD colors and round/phase OCR. Never persist a stale skin.
        await session.Prepare();
        var ocr = session.Ocr!;
        var detected = await new GameThemeDetector(ocr).ReadAsync(frame, bitmap.Width, bitmap.Height);
        Checkpoint("OCR/init and theme");
        var themeId = detected?.Theme switch
        {
            GameShopTheme.Terminal => "terminal",
            GameShopTheme.Ursus => "ursus",
            GameShopTheme.Closure => "closure",
            _ => null
        };
        var uiTheme = new { id = themeId, status = themeId is null ? "unknown" : "detected" };
        detectedTheme = uiTheme;
        if (themeProbe)
        {
            return (0, JsonSerializer.Serialize(new { uiTheme }, json));
        }
        var operators = session.Operators!;
        var names = session.Names!;
        // If the HUD cannot confirm the skin, use the base layout only for a reviewable draft.
        var theme = detected?.Theme ?? GameShopTheme.Terminal;
        var reader = session.Reader!;
        reader.Reset();
        reader.Theme = theme;
        var templates = session.Templates!;
        var classifier = session.Classifier!;
        var tracker = new FieldTracker();
        tracker.ConfigureSummons(session.Summons!);
        tracker.ConfigureMaps(session.Maps!);
        var appearances = new Dictionary<string,string?>();
        tracker.ConfigureIdentity(operators, (patch, tier, candidates) => templates.MatchCellWidth(patch, tier, candidates, appearances),
            classifier, (patch, foreground) => templates.WithOcclusion(patch, foreground, appearances),
            (patch, tier, candidates) => templates.CropModelInput(patch, tier, candidates, appearances));
        var prototypes = session.Prototypes!;
        Checkpoint("models and templates");
        tracker.ConfigurePrototypes(_ => false, (patch, tier, candidates) =>
            prototypes.MatchUnknown(templates, patch, tier, candidates, appearances));

        // Construct only the read-only one-shot scanner. Never start scheduled scanning or controls.
        using var scanner = new OcrScannerService(capture, new GarrisonOcrStrategy(), new ShopReader(ocr, names) { Theme = theme },
            ocr, new ASPAssistant.Core.GameState.GameState(), () => Array.Empty<string>());
        var field = await scanner.ReadFieldFrameAsync(frame, DateTimeOffset.UtcNow, async (png, time, economy, main, shop, cards) =>
        {
            reader.BossRound = economy?.IsFinalRound == true;
            var observation = await reader.ReadAsync(png, time, economy, main, shop, cards, readShop: false);
            Checkpoint("HUD and board");
            if (Environment.GetEnvironmentVariable("GARRISON_DIAGNOSTIC") == "1")
                Console.Error.WriteLine($"[GarrisonBoard] main={observation.MainScreen} rest={observation.IsRest} map={observation.MapId} cells={observation.Cells.Count} occupied={observation.Cells.Count(c => c.Value > 0)} final={reader.BossRound}");
            if (observation.MainScreen && !observation.IsRest) fallbackFrame = null;
            if (!observation.MainScreen || !observation.IsRest)
                throw new InvalidOperationException("没有确认休整棋盘，未覆盖原阵容。请关闭面板再试。");
            if (observation.Cells.Count == 0 || !observation.Cells.Values.Any(tier => tier > 0))
                throw new InvalidOperationException("没有确认到有效干员格，未覆盖原阵容。");
            tracker.Observe(observation, recognize: true, force: true);
            Checkpoint("operator identities");
            return tracker.State ?? throw new InvalidOperationException("未得到棋盘识别结果。");
        });

        object? state = null;
        string? warning = field.MapId is null ? "地图名称待确认，已按识别出的棋盘格摆位，请核对位置。" : null;
        if (field.Round is int round)
        {
            try
            {
                var bar = new CovenantBarReader(ocr, data, session.CovenantNames!);
                var readings = await bar.ReadAsync(frame, GameUiScale.Shop(bitmap));
                if (!readings.Skipped)
                    state = new { round = Fact(round), mapId = Fact(field.MapId), covenants = Fact(readings.Items
                        .Where(x => x.Level is >= 1 and <= 3).Select(x => new { id = Fact(x.Id + "Ship"),
                            level = Fact(x.Level), layers = Fact(x.Layers) }).ToArray()) };
            }
            catch { warning = (warning ?? "") + "顶栏盟约无法确认，请核对。"; }
        }
        // Json is restricted to the board snapshot; no screenshot or account data is returned.
        Checkpoint("covenants");
        var result = JsonSerializer.Serialize(new { source = mode, uiTheme, field = new { field.MapId, field.Round, field.Units },
            state, warning }, json);
        session.PreviousMode = mode;
        session.PreviousFrame = frame;
        session.PreviousResult = result;
        return (0, result);
    }
    catch (Exception ex)
    {
        var reason = ex.GetBaseException();
        string error = reason is InvalidOperationException && reason.Message.Any(c => c >= '\u4e00' && c <= '\u9fff')
            ? reason.Message : "截图识别失败。确认 Windows x64、识别组件和运行库安装完整，再回到休整棋盘重试。（"
                + reason.GetType().Name + "）";
        return (1, JsonSerializer.Serialize(new { error, uiTheme = detectedTheme,
            fallbackFrame = fallbackFrame is null ? null : Convert.ToBase64String(fallbackFrame) }, json));
    }
}
static object Fact<T>(T value) => new { source = "read", value };

sealed class RecognitionSession(string directory) : IDisposable
{
    public string DataDirectory { get; } = directory;
    public GameConnectionService Connection { get; } = new();
    private ScreenCaptureService? _capture;
    public ScreenCaptureService Capture => _capture ??= new ScreenCaptureService(Connection);
    public MaaOcrEngine? Ocr { get; private set; }
    public FieldReader? Reader { get; private set; }
    public SpriteMatcher? Templates { get; private set; }
    public SpriteModelMatcher? Classifier { get; private set; }
    public IReadOnlyList<ASPAssistant.Core.Models.Operator>? Operators { get; private set; }
    public string[]? Names { get; private set; }
    public SummonDefinition[]? Summons { get; private set; }
    public GarrisonBoardData? Maps { get; private set; }
    public PrototypeCatalog? Prototypes { get; private set; }
    public Dictionary<string, string>? CovenantNames { get; private set; }
    public string? PreviousMode, PreviousResult;
    public byte[]? PreviousFrame;
    private bool _prepared;

    public async Task Prepare()
    {
        if (_prepared) return;
        string Data(string name) => Path.Combine(DataDirectory, name);
        foreach (var name in new[] {"operators.json","garrison_maps.json","covenant_ids.json","sprite-templates.bin.gz","sprite-model.onnx","sprite-model-classes.json","model/ocr/rec.onnx","model/ocr/det.onnx"})
            if (!File.Exists(Data(name))) throw new InvalidOperationException("识别资源不完整，请重新运行独立版构建脚本。");
        Ocr ??= new MaaOcrEngine(DataDirectory);
        Operators ??= await new ASPAssistant.Core.Data.JsonDataStore(DataDirectory).LoadOperatorsAsync();
        Names ??= Operators.Select(o => o.Name).Distinct().ToArray();
        Reader ??= new FieldReader(DataDirectory, Ocr, Names);
        Templates ??= new SpriteMatcher(Data("sprite-templates.bin.gz"));
        Classifier ??= new SpriteModelMatcher(Data("sprite-model.onnx"), Data("sprite-model-classes.json"));
        Summons ??= SummonCatalog.Load(DataDirectory);
        using var maps = JsonDocument.Parse(await File.ReadAllTextAsync(Data("garrison_maps.json")));
        Maps = GarrisonBoardStore.Parse(maps.RootElement);
        Prototypes ??= new PrototypeCatalog(DataDirectory);
        var ids = JsonSerializer.Deserialize<Dictionary<string,string>>(await File.ReadAllTextAsync(Data("covenant_ids.json")))!;
        CovenantNames = ids.ToDictionary(k => k.Value, k => k.Key);
        _prepared = true;
    }

    public void Dispose()
    {
        Classifier?.Dispose();
        Templates?.Dispose();
        Reader?.Dispose();
        Ocr?.Dispose();
        Connection.Dispose();
    }
}
