import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A tiny fake of the Web Audio API: enough to check when the element gets routed.
class FakeContext extends EventTarget {
  static instances: FakeContext[] = [];
  static startState: AudioContextState = "suspended";
  static allowResumeAtStart = true;
  state: AudioContextState = FakeContext.startState;
  allowResume = FakeContext.allowResumeAtStart;
  destination = {};
  createMediaElementSource = vi.fn(() => ({ connect: vi.fn() }));
  createAnalyser = vi.fn(() => ({ fftSize: 0, smoothingTimeConstant: 0, minDecibels: 0, maxDecibels: 0, connect: vi.fn(), frequencyBinCount: 1024 }));
  resume = vi.fn(async () => {
    if (this.allowResume) this.setState("running");
  });
  constructor() {
    super();
    FakeContext.instances.push(this);
  }
  setState(state: AudioContextState) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

async function setup() {
  vi.resetModules();
  const audioElement = await import("@/features/player/audio-element");
  const graph = await import("../audio-graph");
  const audio = document.createElement("audio");
  audioElement.setAudioElement(audio);
  return { graph, audio };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  FakeContext.instances = [];
  FakeContext.startState = "suspended";
  FakeContext.allowResumeAtStart = true;
  vi.stubGlobal("AudioContext", FakeContext);
});

afterEach(() => vi.unstubAllGlobals());

describe("audio graph", () => {
  it("creates nothing until a visualizer asks and the audio plays", async () => {
    const { graph, audio } = await setup();
    audio.dispatchEvent(new Event("play"));
    expect(FakeContext.instances).toHaveLength(0);

    graph.requestAnalyser();
    expect(FakeContext.instances).toHaveLength(0);

    audio.dispatchEvent(new Event("play"));
    expect(FakeContext.instances).toHaveLength(1);
  });

  it("never routes the element into a context that is not running", async () => {
    FakeContext.allowResumeAtStart = false;
    const { graph, audio } = await setup();
    graph.requestAnalyser();
    audio.dispatchEvent(new Event("play"));
    const context = FakeContext.instances[0];
    await flush();
    expect(context.resume).toHaveBeenCalled();
    expect(context.createMediaElementSource).not.toHaveBeenCalled();
    expect(graph.getAnalyser()).toBeNull();

    context.allowResume = true;
    document.dispatchEvent(new Event("pointerdown"));
    await flush();
    expect(context.state).toBe("running");
    expect(context.createMediaElementSource).toHaveBeenCalledTimes(1);
    expect(graph.getAnalyser()).not.toBeNull();
  });

  it("calls createMediaElementSource only once across many plays", async () => {
    FakeContext.startState = "running";
    const { graph, audio } = await setup();
    graph.requestAnalyser();
    for (let i = 0; i < 5; i++) {
      audio.dispatchEvent(new Event("play"));
      audio.dispatchEvent(new Event("playing"));
    }
    await flush();
    expect(FakeContext.instances).toHaveLength(1);
    expect(FakeContext.instances[0].createMediaElementSource).toHaveBeenCalledTimes(1);
  });

  it("resumes on every play once routed", async () => {
    FakeContext.startState = "running";
    const { graph, audio } = await setup();
    graph.requestAnalyser();
    audio.dispatchEvent(new Event("play"));
    const context = FakeContext.instances[0];
    context.state = "interrupted" as AudioContextState;
    audio.dispatchEvent(new Event("play"));
    await flush();
    expect(context.resume).toHaveBeenCalled();
    expect(context.state).toBe("running");
  });

  it("does nothing when Web Audio is not available", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const { graph, audio } = await setup();
    graph.requestAnalyser();
    audio.dispatchEvent(new Event("play"));
    expect(graph.getAnalyser()).toBeNull();
  });
});
