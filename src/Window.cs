using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Diagnostics;
using static PlayShelf.IO;
namespace PlayShelf;

internal sealed partial class Window : Form
{
    const string Origin = "https://io.github.ulysses-qc.youxia/";
    readonly WebView2 web = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(15, 16, 20) };
    readonly System.Windows.Forms.Timer timer = new() { Interval = 45000 };
    readonly System.Windows.Forms.Timer testTimeout = new() { Interval = 30000 };
    readonly NotifyIcon tray = new() { Text = "游匣  ·  后台读取本机游戏库" };
    readonly EventWaitHandle wake;
    readonly bool check;
    readonly CancellationTokenSource closing = new();
    bool importing;
    bool syncing, ready, shutting, loaded, inTray, noMain, opening;
    long signature;
    string preferences = "{}";
    Library library; Scanner? scanner;
    RegisteredWaitHandle? handle;
    private CoreWebView2 Core => web.CoreWebView2;
    public Window(Library initial, bool check, EventWaitHandle wake)
    {
        this.check = check; this.wake = wake; library = initial;
        Text = "游匣  ·  游戏海报墙"; Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        AutoScaleMode = AutoScaleMode.Dpi; AutoScaleDimensions = new SizeF(96, 96);
        BackColor = Color.FromArgb(15, 16, 20);
        var work = Screen.PrimaryScreen!.WorkingArea;
        float scale = DeviceDpi / 96f;
        Size = new Size(Math.Min(work.Width, (int)(1600 * scale)), Math.Min(work.Height, (int)(1000 * scale)));
        MinimumSize = new Size(Math.Min(work.Width, (int)(860 * scale)), Math.Min(work.Height, (int)(620 * scale)));
        StartPosition = FormStartPosition.CenterScreen;
        if (check) { StartPosition = FormStartPosition.Manual; Location = new Point(SystemInformation.VirtualScreen.Right + 300, work.Top + 40); ShowInTaskbar = false; Size = new Size(Math.Min((int)(1540 * scale), work.Width), Math.Min((int)(990 * scale), work.Height)); }
        Controls.Add(web);
        tray.Icon = Icon;
        var menu = new ContextMenuStrip();
        menu.Items.Add("打开游匣", null, (_, _) => ShowLibrary());
        menu.Items.Add("立即读取库存", null, async (_, _) => await Sync(false));
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("退出", null, (_, _) => { shutting = true; Close(); });
        tray.ContextMenuStrip = menu; tray.DoubleClick += (_, _) => ShowLibrary();
        timer.Tick += async (_, _) =>
        {
            if (syncing || importing || shutting) return;
            try { long now = await Task.Run(() => new SourcePaths().Signature()); if (!shutting && now != signature) await Sync(false); }
            catch {/* The last complete snapshot remains usable. */}
        };
        testTimeout.Tick += (_, _) => { Save(Here("验证失败.txt"), "未在规定时间内打开内置页面"); Close(); };
        Shown += async (_, _) => await Initialize();
        FormClosing += (_, e) =>
        {
            if (!check && !shutting && e.CloseReason == CloseReason.UserClosing && J(Here("我的偏好.json"), true).Yes("toTray"))
            {
                e.Cancel = true; Background(); return;
            }
            CancelReading(); shutting = true; closing.Cancel(); timer.Stop(); testTimeout.Stop(); tray.Visible = false; handle?.Unregister(null);
        };
        FormClosed += (_, _) => { closing.Dispose(); testTimeout.Dispose(); timer.Dispose(); tray.Dispose(); menu.Dispose(); web.Dispose(); Art.Release(); if (noMain) Application.ExitThread(); };
    }
    protected override bool ShowWithoutActivation => check;
    void Listen()
    {
        handle ??= ThreadPool.RegisterWaitForSingleObject(wake, (_, _) => { if (IsHandleCreated && !IsDisposed && !shutting) try { BeginInvoke(ShowLibrary); } catch { } }, null, Timeout.Infinite, false);
    }
    internal void StartInTray()
    {
        noMain = true; inTray = true;
        _ = Handle;
        tray.Visible = true;
        Listen();
        BeginInvoke((Action)(async () => { timer.Start(); await Sync(false); }));
    }
    void ShowLibrary()
    {
        if (shutting || IsDisposed) return;
        inTray = false;
        if (loaded && Core.IsSuspended) Core.Resume();
        web.Visible = true;
        Show();
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        if (!check) Activate(); tray.Visible = false;
        Post(new { type = "snapshot", data = library, quiet = true });
    }
    async void Background()
    {
        if (check || shutting) return;
        CancelReading(); Post(new { type = "shelved" }); SetViewer(false);
        inTray = true; tray.Visible = true; web.Visible = false; Hide();
        try
        {
            await Task.Delay(160);
            if (!loaded || !inTray || shutting || IsDisposed) return;
            bool suspended = await Core.TrySuspendAsync();
            if (suspended && !inTray && !shutting && Core.IsSuspended) Core.Resume();
        }
        catch { }
    }
    async Task Initialize()
    {
        if (loaded || opening || shutting) return;
        opening = true;
        try
        {
            if (check) testTimeout.Start();
            var old = J(Here("我的偏好.json"), true);
            if (!check && old.ValueKind == JsonValueKind.Object) preferences = old.GetRawText();
            ApplyMediaPolicy(JsonSerializer.Deserialize<JsonElement>(preferences));
            Listen();
            string cache = check ? Here("WebView测试") : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "YouXiaLibrary", "Public", "WebView");
            var env = await CoreWebView2Environment.CreateAsync(null, cache);
            await web.EnsureCoreWebView2Async(env);
            if (check) Core.IsMuted = true;
            if (shutting) return;
            loaded = true;
            var settings = Core.Settings;
            settings.AreDevToolsEnabled = false; settings.AreDefaultContextMenusEnabled = false; settings.IsStatusBarEnabled = false;
            settings.IsZoomControlEnabled = true; settings.IsBuiltInErrorPageEnabled = false;
            settings.IsGeneralAutofillEnabled = false; settings.IsPasswordAutosaveEnabled = false;
            Core.NavigationStarting += (_, e) => { e.Cancel = e.Uri != Origin && e.Uri != Origin + "index.html"; };
            Core.NewWindowRequested += (_, e) => e.Handled = true;
            Core.PermissionRequested += (_, e) => e.State = CoreWebView2PermissionState.Deny;
            Core.DownloadStarting += (_, e) => e.Cancel = true;
            settings.AreHostObjectsAllowed = false;
            WatchViewer();
            Core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All, CoreWebView2WebResourceRequestSourceKinds.All);
            Core.WebResourceRequested += (_, e) =>
            {
                if (e.Request.Uri.StartsWith(Origin, StringComparison.Ordinal) || !mediaAllowed)
                    Serve(env, e);
            };
            Core.WebMessageReceived += OnMessage;
            Core.Navigate(Origin);
        }
        catch (Exception e)
        {
            if (check) Save(Here("验证失败.txt"), e.ToString());
            else { shutting = true; MessageBox.Show("窗口启动失败，请检查 Microsoft Edge WebView2 运行时。\n" + e.Message, "游匣", MessageBoxButtons.OK, MessageBoxIcon.Warning); }
            Close();
        }
    }
    void Serve(CoreWebView2Environment env, CoreWebView2WebResourceRequestedEventArgs e)
    {
        Stream? body = null; string mime = "application/octet-stream"; bool immutable = false;
        try
        {
            if (e.Request.Uri.StartsWith(Origin, StringComparison.Ordinal))
            {
                string path = new Uri(e.Request.Uri).AbsolutePath.TrimStart('/');
                if (path == "" || path == "index.html") { body = Resource("index.html"); mime = "text/html; charset=utf-8"; }
                else if (path is "app.js" or "media.js" or "style.css" or "media.css" or "brand.svg")
                {
                    body = Resource(path); mime = path switch { "app.js" or "media.js" => "text/javascript; charset=utf-8", "style.css" or "media.css" => "text/css; charset=utf-8", _ => "image/svg+xml" };
                }
                else if (path.StartsWith("art/", StringComparison.Ordinal))
                {
                    body = Art.Read(path[4..]); mime = "image/jpeg"; immutable = true;
                    if (body != null)
                    {
                        Span<byte> head = stackalloc byte[16]; body.ReadExactly(head); body.Position = 0;
                        if (head[0] == 137) mime = "image/png";
                        if (head[0] == 82) mime = "image/webp";
                        if (head[4] == 102 && head[5] == 116 && head[6] == 121 && head[7] == 112) mime = "image/avif";
                    }
                }
            }
        }
        catch { body?.Dispose(); body = null; }
        string headers = $"Content-Type: {mime}\r\nCache-Control: " + (immutable ? "private, max-age=604800, immutable" : "no-store") +
            "\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com https://shared.akamai.steamstatic.com https://shared.cloudflare.steamstatic.com https://shared.steamstatic.com https://cdn.akamai.steamstatic.com https://cdn.cloudflare.steamstatic.com https://cdn.steamstatic.com; frame-src https://www.youtube-nocookie.com; script-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'\r\n";
        e.Response = body != null ? env.CreateWebResourceResponse(body, 200, "OK", headers) : env.CreateWebResourceResponse(null, 404, "Not found", "Cache-Control: no-store");
    }
    void Post(object data)
    {
        if (ready && !shutting && !inTray && !IsDisposed && loaded && !Core.IsSuspended) Core.PostWebMessageAsJson(JsonSerializer.Serialize(data, Json));
    }
    void Alert(string msg) => Post(new { type = "notice", text = msg });
    async Task Sync(bool manual)
    {
        if (shutting) return;
        if (syncing || importing) { if (manual) Alert("正在读取本机库存，请稍候"); return; }
        syncing = true;
        try
        {
            if (manual || library.Rows.Count == 0) Post(new { type = "busy" });
            var prev = library;
            var result = await Task.Run(() =>
            {
                scanner ??= new Scanner();
                var sig = new SourcePaths().Signature(); var fresh = scanner.Scan(prev);
                return (fresh, sig);
            });
            if (shutting) return;
            signature = result.sig;
            library = result.fresh;
            Post(new { type = "snapshot", data = library, manual, quiet = !manual });
        }
        catch (Exception e)
        {
            if (check) Save(Here("扫描失败.txt"), e.ToString());
            Alert("读取未完成，已保留原有库存。请稍候重试。");
        }
        finally { syncing = false; }
    }
    async void OnMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (shutting || !e.Source.StartsWith(Origin, StringComparison.Ordinal)) return;
        try
        {
            var msg = JsonSerializer.Deserialize<JsonElement>(e.WebMessageAsJson);
            var arg = msg.Str("id"); var type = msg.Str("type");
            switch (type)
            {
                case "ready":
                    ready = true;
                    Post(new { type = "init", data = library, prefs = JsonSerializer.Deserialize<JsonElement>(preferences), native = true });
                    if (check) { await ValidateUi(); return; }
                    timer.Start(); if (scanner == null) await Sync(false); break;
                case "save":
                    var state = msg.Get("prefs");
                    if (!check && state.ValueKind == JsonValueKind.Object && state.GetRawText().Length < 1500000)
                    {
                        preferences = state.GetRawText();
                        ApplyMediaPolicy(state);
                        Save(Here("我的偏好.json"), preferences);
                    }
                    break;
                case "refresh": await Sync(true); break;
                case "importTimes": await ImportAsync(true); break;
                case "importFile": await ImportAsync(false); break;
                case "background": Background(); break;
                case "getMedia": RequestMedia(msg); break;
                case "cancelMedia": CancelReading(); break;
                case "viewer": SetViewer(msg.Yes("show")); break;
                case "mediaLink": OpenSource(arg, msg.Str("video")); break;
                case "open": if (!check) Open(arg, msg.Str("target")); break;
                case "export": if (!check) { await Task.Yield(); if (!shutting) Export(msg.Get("rows")); } break;
                case "poster": if (!check) await ExportWallpaper(msg); break;
                case "close": if (!check) { shutting = true; Close(); } break;
            }
        }
        catch (Exception ex)
        {
            if (check) Save(Here("验证失败.txt"), ex.ToString());
            Alert("操作未能完成。请确认数据目录可写或相应平台已安装。");
        }
    }
    async Task ImportAsync(bool online)
    {
        await Task.Yield();
        if (shutting || inTray || check) return;
        if (importing || syncing) { Alert("正在更新数据，请稍后再试。"); return; }

        string file = "";
        if (online)
        {
            const string info = "从 GitHub 的 johagan94/hltb-dataset-plugin 下载固定版本的时长表（约 37 MB），在本机按游戏名称匹配。\n\n仅访问 raw.githubusercontent.com，不发送库存或账号信息。要继续吗？";
            if (MessageBox.Show(this, info, "下载 HowLongToBeat 离线参考",
                MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) != DialogResult.Yes)
                return;
        }
        else
        {
            using var picker = new OpenFileDialog
            {
                Title = "选择时长或 Steam 统计文件",
                CheckFileExists = true,
                Filter = "CSV 或 ZIP|*.csv;*.zip",
                RestoreDirectory = true
            };
            if (picker.ShowDialog(this) != DialogResult.OK) return;
            file = picker.FileName;
        }
        if (shutting || syncing || importing) return;
        importing = true;
        Post(new { type = "import", active = true });
        string result;
        try
        {
            var token = closing.Token;
            result = online
                ? await Task.Run(() => ReferenceImport.FetchTimes(token), token)
                : await Task.Run(() => ReferenceImport.FromFile(file, token), token);
            scanner = null;
        }
        catch (Exception ex) when (ex is IOException or InvalidDataException or UnauthorizedAccessException
            or System.Net.Http.HttpRequestException or OperationCanceledException or ArgumentException)
        {
            result = online ? "下载或校验未完成。可改用本地 CSV。" : "未能读取参考数据，请检查 CSV 的列名与内容。";
        }
        finally
        {
            importing = false;
            Post(new { type = "import", active = false });
        }
        if (shutting) return;
        if (scanner == null) await Sync(false);
        Alert(result);
    }
    void Open(string id, string target)
    {
        var g = library.Rows.FirstOrDefault(x => x.Id == id);
        if (g == null || id.Length < 2) return;
        bool steam = id.StartsWith('s'); string app = id[1..]; string link = "";
        if (target == "time" && g.Meta.Num("hid") is > 0 and < 100000000) link = "https://howlongtobeat.com/game/" + g.Meta.Num("hid");
        else if (target == "store")
        {
            link = steam && int.TryParse(app, out _) ? "https://store.steampowered.com/app/" + app + "/?l=schinese" : "https://store.epicgames.com/zh-CN/browse?q=" + Uri.EscapeDataString(g.Title);
        }
        else if (target == "launch" && g.Installed)
        {
            if (steam && int.TryParse(app, out _)) link = "steam://rungameid/" + app;
            else if (!steam)
            {
                var key = EpicReader.LaunchId(new SourcePaths(), app);
                if (key != "") link = "com.epicgames.launcher://apps/" + key + "?action=launch&silent=true";
            }
        }
        else if (target == "library")
        {
            if (steam && int.TryParse(app, out _)) link = "steam://nav/games/details/" + app;
            else if (!steam) link = "com.epicgames.launcher://store/library";
        }
        else if (target == "install" && !g.Installed && !g.Incompatible)
        {
            if (steam && int.TryParse(app, out _)) link = "steam://install/" + app;
            else if (!steam && StrId(app) != "") link = "com.epicgames.launcher://apps/" + Uri.EscapeDataString(app) + "?action=install";
        }
        else if (target == "copy") { Clipboard.SetText(g.Title); Alert("已复制平台原名"); return; }
        if (link == "") { Alert("该条目暂时无法打开，请先刷新。"); return; }
        try { Process.Start(new ProcessStartInfo(link) { UseShellExecute = true }); }
        catch { Alert("没有找到对应的启动器或浏览器。"); }
    }
    async Task ExportWallpaper(JsonElement msg)
    {
        await Task.Yield();
        if (shutting || inTray) return;
        var photo = msg.Str("data");
        if (photo.Length < 1024 || photo.Length > 64000000) { Alert("图片大小异常，可以试试导出 4K。"); return; }
        var bytes = Convert.FromBase64String(photo);
        if (bytes[0] != 255 || bytes[1] != 216 || bytes[2] != 255 || bytes[^2] != 255 || bytes[^1] != 217) throw new InvalidDataException();
        int size = msg.Num("size") == 8 ? 8 : 4;
        long count = Math.Clamp(msg.Num("count"), 1, 50000);
        string name = $"游戏海报墙-{count}款-{size}K.jpg";
        using var picker = new SaveFileDialog { Filter = "JPEG 图片|*.jpg", DefaultExt = "jpg", FileName = name, OverwritePrompt = true, AddExtension = true, RestoreDirectory = true };
        if (picker.ShowDialog(this) != DialogResult.OK) return;
        if (!string.Equals(Path.GetExtension(picker.FileName), ".jpg", StringComparison.OrdinalIgnoreCase)) { Alert("请选择 JPG 文件名。"); return; }
        await File.WriteAllBytesAsync(picker.FileName, bytes);
        Alert("已保存 " + size + "K 海报墙");
    }
    void Export(JsonElement rows)
    {
        if (rows.ValueKind != JsonValueKind.Array || rows.GetArrayLength() > 30000) return;
        using var dialog = new SaveFileDialog { Filter = "CSV 表格|*.csv", FileName = "游匣-游戏清单-" + DateTime.Today.ToString("yyyyMMdd") + ".csv", OverwritePrompt = true, AddExtension = true, RestoreDirectory = true };
        if (dialog.ShowDialog(this) != DialogResult.OK) return;
        if (!string.Equals(Path.GetExtension(dialog.FileName), ".csv", StringComparison.OrdinalIgnoreCase)) { Alert("请选择 CSV 文件名。"); return; }
        static string Q(string s)
        {
            s = s.Replace('\r', ' ').Replace('\n', ' ').Trim();
            if (s.Length > 0 && "=+-@\t".Contains(s[0])) s = "'" + s;
            return "\"" + s.Replace("\"", "\"\"") + "\"";
        }
        using var output = new StreamWriter(dialog.FileName, false, new UTF8Encoding(true));
        output.WriteLine("游戏名,原名,平台,游戏类型,个人游玩分钟,主线参考分钟,主线加支线分钟,游戏大小（MB）,容量依据,建议单次分钟,安装状态,清单,备注");
        foreach (var row in rows.Seq()) output.WriteLine(string.Join(",", row.Seq().Take(13).Select(c => Q(c.ToString()))));
        Alert("已导出当前清单");
    }
    async Task ValidateUi()
    {
        try
        {
            await Task.Delay(1300);
            var status = await Core.ExecuteScriptAsync("({title:document.title,stage:document.querySelector('h1')?.innerText,rows:document.querySelectorAll('.game').length,text:document.body.innerText.slice(0,300),images:[...document.querySelectorAll('img')].filter(i=>i.complete&&i.naturalWidth).length,errors:window.errors||[]})");
            Save(Here("界面验证.json"), status);
            using var output = File.Create(Here("窗口.png"));
            await Core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, output);
        }
        catch (Exception e) { Save(Here("验证失败.txt"), e.ToString()); }
        finally { Close(); }
    }
}
