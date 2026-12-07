import { installSkills } from "../src/skill_installer.js";

if (
  process.env.npm_config_global === "true" &&
  !process.env.CI &&
  process.env.WHART_UI_SKIP_POSTINSTALL !== "1"
) {
  try {
    installSkills({ target: "auto", quiet: false });
    console.log(
      "💡 运行 whart-ui setup 可一键下载并启动本地开源模型，或运行 whart-ui config set endpoint <url> 接入已有服务"
    );
  } catch {}
}
