using System.IO.Compression;
using System.Text.RegularExpressions;
using static PlayShelf.IO;

namespace PlayShelf;

internal static class Art
{
    const int MaxImage = 20 * 1024 * 1024;
    static readonly object Gate = new();
    static ZipArchive? viewer;
    public static string FileName => Here("海报.pack");

    static ZipArchive? OpenArchive()
    {
        if (!File.Exists(FileName)) return null;
        var file = new FileStream(FileName, FileMode.Open, FileAccess.Read,
            FileShare.ReadWrite | FileShare.Delete);
        try
        {
            var archive = new ZipArchive(file, ZipArchiveMode.Read);
            _ = archive.Entries.Count;
            return archive;
        }
        catch (InvalidDataException) { file.Dispose(); return null; }
        catch { file.Dispose(); throw; }
    }

    public static void Release()
    {
        lock (Gate)
        {
            viewer?.Dispose();
            viewer = null;
        }
    }

    public static Stream? Read(string name)
    {
        if (name.Length > 200 || !Regex.IsMatch(name, @"^[es][a-zA-Z0-9_-]+\.(jpg|jpeg|webp|png)$"))
            return null;
        lock (Gate)
        {
            viewer ??= OpenArchive();
            var entry = viewer?.GetEntry(name);
            if (entry == null || entry.Length is < 16 or > MaxImage) return null;
            // The caller gets independent bytes, never a live handle into the ZIP.
            var bytes = new byte[(int)entry.Length];
            using var stream = entry.Open();
            stream.ReadExactly(bytes);
            return new MemoryStream(bytes, writable: false);
        }
    }

    public static void Prepare(Library library)
    {
        string temp = FileName + ".partial";
        using (var previous = OpenArchive())
        {
            var planned = new Dictionary<string, string?>();
            bool changed = previous == null;

            string? Slot(Game g, string? file, string key, string? old)
            {
                if (file == null || !File.Exists(file))
                {
                    if (string.IsNullOrEmpty(old) || previous?.GetEntry(old) == null) return null;
                    planned[old] = null;
                    return old;
                }
                var info = new FileInfo(file);
                if (info.Length is > MaxImage or < 300) return null;
                var name = $"{g.Id}-{key}-{info.LastWriteTimeUtc.Ticks:x}-{info.Length:x}{info.Extension.ToLowerInvariant()}";
                if (previous?.GetEntry(name)?.Length != info.Length) changed = true;
                planned[name] = file;
                return name;
            }

            foreach (var g in library.Rows)
            {
                g.Cover = Slot(g, g.PosterFile, "p", g.Cover);
                g.Hero = Slot(g, g.HeroFile, "w", g.Hero);
            }
            if (!changed && previous?.Entries.Count == planned.Count) return;

            using var destination = File.Create(temp);
            using var zip = new ZipArchive(destination, ZipArchiveMode.Create);
            foreach (var (name, file) in planned)
            {
                var entry = zip.CreateEntry(name, CompressionLevel.NoCompression);
                using var output = entry.Open();
                if (previous?.GetEntry(name) is { } old && old.Length <= MaxImage
                    && (file == null || new FileInfo(file).Length == old.Length))
                {
                    using var input = old.Open();
                    input.CopyTo(output);
                }
                else if (file != null)
                {
                    output.Write(Bytes(file, MaxImage));
                }
            }
        }

        // Windows requires both the builder and viewer to release the destination.
        // Keep the UI responsive during packing, serialize only the final swap.
        lock (Gate)
        {
            Release();
            File.Move(temp, FileName, true);
        }
    }
}
