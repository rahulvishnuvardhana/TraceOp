import { defineEndformConfig } from "endform"

// The Playwright suite targets http://localhost:3000 and has no Playwright
// `webServer`, so Endform's remote runners can't reach it by default. This
// routes loopback traffic from the remote runners back through the machine
// running the Endform CLI, where a local dev/preview server listens on :3000.
export default defineEndformConfig({
  proxyNetworkHosts: ["<loopback>"],
})
