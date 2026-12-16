import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { llmsFiles } from './src/seo/llms'

/** Emits /llms.txt, /llms-full.txt and per-project / per-post Markdown (see src/seo/llms.ts). */
function llmsTxt(): Plugin {
  const type = (path: string) =>
    path.endsWith('.xml')
      ? 'application/xml; charset=utf-8'
      : path.endsWith('.md')
        ? 'text/markdown; charset=utf-8'
        : 'text/plain; charset=utf-8'
  return {
    name: 'llms-txt',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\//, '')
        const body = llmsFiles()[path]
        if (body === undefined) return next()
        res.setHeader('Content-Type', type(path))
        res.end(body)
      })
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(llmsFiles())) {
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), llmsTxt()],
})
