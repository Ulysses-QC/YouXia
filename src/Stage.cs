using System.Diagnostics;
using System.Text.Json;
using static PlayShelf.IO;

namespace PlayShelf;

internal sealed partial class Window
{
    CancellationTokenSource? activeReader;
    bool viewing;
    bool mediaAllowed;

    void ApplyMediaPolicy(JsonElement state)
    {
        mediaAllowed = state.Yes("onlineMedia");
        if (!mediaAllowed) CancelReading();
    }
    Rectangle windowArea;
    Size previousMinimum;
    FormWindowState previousWindow;
    FormBorderStyle previousFrame;

    void CancelReading()
    {
        var reader = activeReader;
        activeReader = null;
        reader?.Cancel();
    }

    async void RequestMedia(JsonElement message)
    {
        string id = message.Str("id");
        var game = library.Rows.FirstOrDefault(r => r.Id == id);
        int request = (int)message.Num("request");
        if (!mediaAllowed || game == null || !ready || shutting || inTray || request < 1) return;
        CancelReading();
        var reader = new CancellationTokenSource();
        activeReader = reader;
        void Reply(MediaSet media, bool busy)
        {
            if (reader != activeReader || reader.IsCancellationRequested || inTray || shutting || IsDisposed) return;
            if (media.Required > 0)
            {
                game.Required = media.Required;
                game.Basis = media.Basis;
            }
            Post(new { type = "media", id, request, media, busy });
        }
        try
        {
            // IO awaits resume on the form's context, and only the current
            // game may update its open detail panel.
            await GameMedia.Resolve(game, message.Yes("fresh"), Reply, reader.Token);
        }
        catch (OperationCanceledException) { }
        catch (Exception) { Reply(GameMedia.Read(game), false); }
        finally
        {
            if (activeReader == reader) activeReader = null;
            reader.Dispose();
        }
    }

    void OpenSource(string id, string video)
    {
        var game = library.Rows.FirstOrDefault(g => g.Id == id);
        if (!mediaAllowed || game == null || check || inTray || shutting) return;
        string link;
        if (video == "search")
            link = "https://www.youtube.com/results?search_query=" + Uri.EscapeDataString(Gameplay.SearchName(game) + " gameplay no commentary walkthrough 4K");
        else if (GameMedia.Read(game).Films.Any(f => f.Id == video))
            link = "https://www.youtube.com/watch?v=" + video;
        else return;
        try { Process.Start(new ProcessStartInfo(link) { UseShellExecute = true }); }
        catch { Alert("无法打开默认浏览器"); }
    }

    void SetViewer(bool show)
    {
        if (show == viewing || shutting || IsDisposed || check || inTray) return;
        SuspendLayout();
        try
        {
            if (show)
            {
                previousWindow = WindowState;
                windowArea = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                previousFrame = FormBorderStyle;
                previousMinimum = MinimumSize;
                MinimumSize = Size.Empty;
                var bounds = Screen.FromHandle(Handle).Bounds;
                WindowState = FormWindowState.Normal;
                FormBorderStyle = FormBorderStyle.None;
                Bounds = bounds;
                viewing = true;
            }
            else
            {
                viewing = false;
                WindowState = FormWindowState.Normal;
                FormBorderStyle = previousFrame;
                MinimumSize = previousMinimum;
                Bounds = windowArea;
                if (previousWindow == FormWindowState.Maximized) WindowState = previousWindow;
            }
        }
        finally { ResumeLayout(true); }
    }

    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
    {
        if (viewing && keyData == Keys.Escape && loaded && !Core.ContainsFullScreenElement)
        {
            Post(new { type = "leaveViewer" });
            return true;
        }
        return base.ProcessCmdKey(ref msg, keyData);
    }
    void WatchViewer()
    {
        // When focus belongs to the embedded player, its own Escape leaves
        // the inner fullscreen layer first. The gallery still has a close button.
        web.KeyDown += (_, args) =>
        {
            if (args.KeyCode == Keys.Escape && viewing && !Core.ContainsFullScreenElement)
            {
                args.Handled = true;
                Post(new { type = "leaveViewer" });
            }
        };
        Core.ContainsFullScreenElementChanged += (_, _) =>
        {
            if (viewing) Post(new { type = "innerFullscreen", value = Core.ContainsFullScreenElement });
        };
        Core.ProcessFailed += (_, _) => { if (viewing) SetViewer(false); };
    }
}
