import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

const asset = (name: string) => readFile(path.join(process.cwd(), "src/assets", name));
let fonts: Promise<Buffer[]> | undefined;

export const size = { width: 1200, height: 630 };

/** Share previews, set as a page of the archive. */
export async function shareImage({ number, title, footer }: { number: string; title: string; footer: string }) {
  fonts ??= Promise.all([asset("newsreader.woff"), asset("newsreader-italic.woff"), asset("plex-mono.woff")]);
  const [serif, italic, mono] = await fonts;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 72px", background: "#F3F0E8", color: "#282923", fontFamily: "Newsreader" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: "3px solid #A94E3B", paddingBottom: 22 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 44, lineHeight: 1 }}><span>the index</span><span style={{ fontStyle: "italic", fontSize: 28, marginTop: 4 }}>of unusual habits</span></div>
          <span style={{ fontFamily: "Plex", fontSize: 26 }}>{number}</span>
        </div>
        <div style={{ display: "flex", fontSize: title.length > 48 ? 80 : 104, lineHeight: 1.02, letterSpacing: "-0.025em" }}>{title}</div>
        <div style={{ display: "flex", fontFamily: "Plex", fontSize: 24, color: "#5B5C53" }}>{footer}</div>
      </div>
    ),
    { ...size, fonts: [
      { name: "Newsreader", data: serif, style: "normal", weight: 400 },
      { name: "Newsreader", data: italic, style: "italic", weight: 400 },
      { name: "Plex", data: mono, style: "normal", weight: 400 },
    ] },
  );
}
