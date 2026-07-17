import { defineChannelPluginEntry } from "openclaw/plugin-sdk/channel-core";
import { zulipPlugin } from "./src/channel.js";
import { setZulipRuntime } from "./src/runtime.js";
export { zulipPlugin } from "./src/channel.js";
export { setZulipRuntime } from "./src/runtime.js";

let registerFullCalled = false;

export default defineChannelPluginEntry({
  id: "zulip",
  name: "Zulip",
  description: "Zulip channel plugin",
  plugin: zulipPlugin,
  registerCliMetadata(api) {
    api.registerCli(
      ({ program }) => {
        program.command("zulip").description("Zulip channel management");
      },
      {
        descriptors: [
          {
            name: "zulip",
            description: "Zulip channel management",
            hasSubcommands: false,
          },
        ],
      },
    );
  },
  registerFull(api) {
    if (registerFullCalled) {
      api.logger.info("[zulip] registerFull already called, skipping duplicate monitor start");
      return;
    }
    registerFullCalled = true;

    const { logger, runtime, config: cfg } = api;

    api.registerChannel({ plugin: zulipPlugin });
    setZulipRuntime(runtime);
    logger.info("[zulip] Plugin registration complete.");
  },
});
