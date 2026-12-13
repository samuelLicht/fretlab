import { describe, expect, it } from "vitest";
import { cleanChannel, guessFromVideo, parseMusicLink, stripTitleNoise, tabSearchLinks } from "./links";

describe("parseMusicLink", () => {
  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s",
    "https://youtu.be/dQw4w9WgXcQ?si=abc",
    "youtube.com/shorts/dQw4w9WgXcQ",
    "https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=RD",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
  ])("reads YouTube link %s", (link) => {
    expect(parseMusicLink(link)).toEqual({
      kind: "youtube",
      id: "dQw4w9WgXcQ",
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    });
  });

  it.each([
    "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=123",
    "https://open.spotify.com/intl-es/track/4uLU6hMCjMI75M1A2tKUQC",
    "spotify:track:4uLU6hMCjMI75M1A2tKUQC",
  ])("reads Spotify link %s", (link) => {
    expect(parseMusicLink(link)).toEqual({
      kind: "spotify",
      type: "track",
      id: "4uLU6hMCjMI75M1A2tKUQC",
      url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    });
  });

  it("tells the Spotify type apart", () => {
    expect(parseMusicLink("https://open.spotify.com/album/1DFixLWuPkv3KT3TnV35m3")).toMatchObject({ type: "album" });
  });

  it("rejects other links", () => {
    expect(parseMusicLink("https://example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseMusicLink("https://youtube.com/watch?v=short")).toBeNull();
    expect(parseMusicLink("hola")).toBeNull();
    expect(parseMusicLink("")).toBeNull();
  });
});

describe("video titles", () => {
  it("removes common noise", () => {
    expect(stripTitleNoise("Metallica - Enter Sandman (Official Music Video)")).toBe("Metallica - Enter Sandman");
    expect(stripTitleNoise("Soda Stereo - De Música Ligera [Video Oficial] [HD]")).toBe("Soda Stereo - De Música Ligera");
    expect(stripTitleNoise("Song (Live at Wembley)")).toBe("Song (Live at Wembley)");
  });

  it("cleans channel names", () => {
    expect(cleanChannel("Arctic Monkeys - Topic")).toBe("Arctic Monkeys");
    expect(cleanChannel("GreenDayVEVO")).toBe("GreenDay");
    expect(cleanChannel("Nirvana Official")).toBe("Nirvana");
  });

  it("guesses artist and song", () => {
    expect(guessFromVideo("Metallica - Enter Sandman (Official Music Video)", "Metallica TV")).toEqual({
      title: "Enter Sandman",
      artist: "Metallica",
    });
    expect(guessFromVideo("Do I Wanna Know?", "Arctic Monkeys - Topic")).toEqual({
      title: "Do I Wanna Know?",
      artist: "Arctic Monkeys",
    });
  });
});

describe("tabSearchLinks", () => {
  it("builds encoded search URLs", () => {
    const links = tabSearchLinks("De Música Ligera", "Soda Stereo");
    expect(links.map((l) => l.site)).toEqual(["Songsterr", "Ultimate Guitar", "YouTube"]);
    expect(links[0].url).toBe("https://www.songsterr.com/?pattern=Soda%20Stereo%20De%20M%C3%BAsica%20Ligera");
  });
});
