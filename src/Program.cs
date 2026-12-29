using System.Text.Json;
using System.Diagnostics;
using static PlayShelf.IO;
namespace PlayShelf;

internal static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        bool check = args.Contains("--verify"), scan = args.Contains("--scan"), tray = args.Contains("--tray") && !check;
        string token = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(Root)))[..16];
        using var run = new Mutex(true, @"Local\PlayShelf-" + token, out bool owner);
        using var wake = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\PlayShelfWake-" + token);
        if (!owner) { if (!scan && !check && !tray) wake.Set(); return 0; }
        try
        {
            Directory.CreateDirectory(Root);
            var current = Scanner.LoadLast();
            if (scan)
            {
                var scanner = new Scanner(); var data = scanner.Scan(current);
                var report = new { data.Scanned, data.EpicOwned, data.SteamCandidates, data.SteamNotice, data.EpicNotice, data.NoSteamTimes, data.NoEpicTimes, epic = data.Rows.Count(g => g.Id[0] == 'e'), steam = data.Rows.Count(g => g.Id[0] == 's'), total = data.Rows.Count, played = data.Rows.Count(g => g.Seconds > 0), small = data.Rows.Count(g => g.Filter != null), installed = data.Rows.Count(g => g.Installed), posters = data.Rows.Count(g => g.Cover != null), hero = data.Rows.Count(g => g.Hero != null), err = scanner.Error != null };
                Save(Here("检查.json"), JsonSerializer.Serialize(report, Json)); return data.Rows.Count == 0 ? 1 : 0;
            }
            ApplicationConfiguration.Initialize();
            using var form = new Window(current, check, wake);
            if (tray) { form.StartInTray(); Application.Run(); }
            else Application.Run(form);
            return 0;
        }
        catch (Exception ex)
        {
            if (scan || check) Save(Here("运行诊断.txt"), ex.ToString());
            else MessageBox.Show("无法打开本地游戏库。请确认应用目录可写，并已安装 Microsoft Edge WebView2 运行时。\n" + ex.Message, "游匣", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return 1;
        }
    }
}
