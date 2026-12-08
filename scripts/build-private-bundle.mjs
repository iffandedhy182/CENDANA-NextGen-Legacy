import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import {
  generateConciergeEmblemDataUrls,
  generateFounderEmblemDataUrls,
} from './extract-founder-emblems.mjs';

const rootDir = process.cwd();
const outDir = path.resolve(rootDir, '.private-dist');
const outFile = path.join(outDir, 'founder-bundle.js');

const hostDepsMap = {
  'react': 'React',
  'lucide-react': 'LucideIcons',
  '../services/firebase': 'authModule',
  '../services/kasbonStore': 'kasbonStore',
  '../services/billingApi': 'billingApi',
  '../services/hostingExportApi': 'hostingExportApi',
  '../services/apiBase': 'apiBase',
  '../utils/subscription': 'subscription',
  '../utils/finance': 'finance',
  '../utils/richText': 'richText',
  '../utils/changelogConfig': 'changelogConfig',
  '../utils/featureStatus': 'featureStatus',
  '../utils/featureUpdates': 'featureUpdates',
  '../utils/devNotifications': 'devNotifications',
  '../utils/developerGuideData': 'developerGuideData',
  '../utils/promoVideoRenderer': 'promoVideoRenderer',
  '../utils/zipBuilder': 'zipBuilder',
  '../config/appInfo': 'appInfoModule',
  '../components/UserGuideView': 'userGuideViewModule',
};

const founderEmblemPlugin = {
  name: 'cendana-founder-emblems',
  setup(build) {
    build.onResolve({ filter: /^\.\/founderEmblemAssets$/ }, (args) => ({
      path: args.path,
      namespace: 'cendana-founder-emblems',
    }));

    build.onLoad({ filter: /.*/, namespace: 'cendana-founder-emblems' }, () => {
      const emblems = generateFounderEmblemDataUrls(rootDir);
      const conciergeEmblems = generateConciergeEmblemDataUrls(rootDir);
      return {
        contents: [
          `export const FOUNDER_EMBLEM_TITLE = ${JSON.stringify(emblems.title)};`,
          `export const FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL = ${JSON.stringify(emblems.symbolUrl)};`,
          `export const FOUNDER_EMBLEM_FULL_TRANSPARENT_URL = ${JSON.stringify(emblems.fullUrl)};`,
          `export const FOUNDER_EMBLEM_AVATAR_URL = ${JSON.stringify(emblems.avatarUrl)};`,
          `export const CONCIERGE_EMBLEM_TITLE = ${JSON.stringify(conciergeEmblems.title)};`,
          `export const CONCIERGE_EMBLEM_SYMBOL_TRANSPARENT_URL = ${JSON.stringify(conciergeEmblems.symbolUrl)};`,
          `export const CONCIERGE_EMBLEM_FULL_TRANSPARENT_URL = ${JSON.stringify(conciergeEmblems.fullUrl)};`,
          `export const CONCIERGE_EMBLEM_AVATAR_URL = ${JSON.stringify(conciergeEmblems.avatarUrl)};`,
        ].join('\n'),
        loader: 'js',
      };
    });
  },
};

// Unverified synthetic textures & patterns remain disabled until official assets are provided.
const EMPTY_MATERIAL_MAP = {
  imperial: '',
  obsidian: '',
  sapphire: '',
  sovereign: '',
  heritage: '',
  platinum: '',
  executive_silver: '',
  executive_teal: '',
  executive_amethyst: '',
};

const imperialMaterialsPlugin = {
  name: 'cendana-imperial-materials',
  setup(build) {
    build.onResolve({ filter: /^\.\/imperialMaterialsAssets$/ }, (args) => ({
      path: args.path,
      namespace: 'cendana-imperial-materials',
    }));

    build.onLoad({ filter: /.*/, namespace: 'cendana-imperial-materials' }, () => ({
      contents: [
        `export const IMPERIAL_PAPER_TEXTURES = ${JSON.stringify(EMPTY_MATERIAL_MAP)};`,
        `export const IMPERIAL_HERITAGE_PATTERNS = ${JSON.stringify(EMPTY_MATERIAL_MAP)};`,
      ].join('\n'),
      loader: 'js',
    }));
  },
};

const hostExternalsPlugin = {
  name: 'cendana-host-externals',
  setup(build) {
    build.onResolve({ filter: /.*/ }, (args) => {
      if (Object.prototype.hasOwnProperty.call(hostDepsMap, args.path)) {
        return {
          path: args.path,
          namespace: 'cendana-host-dep',
        };
      }
      return null;
    });

    build.onLoad({ filter: /.*/, namespace: 'cendana-host-dep' }, (args) => {
      const key = hostDepsMap[args.path];
      if (key === 'authModule') {
        return {
          contents: 'const deps = window.__CENDANA_PRIVATE_HOST_DEPS__; export const auth = deps.auth;',
          loader: 'js',
        };
      }
      if (key === 'appInfoModule') {
        return {
          contents: 'const deps = window.__CENDANA_PRIVATE_HOST_DEPS__; export const APP_INFO = deps.APP_INFO;',
          loader: 'js',
        };
      }
      if (key === 'userGuideViewModule') {
        return {
          contents: 'const deps = window.__CENDANA_PRIVATE_HOST_DEPS__; export const UserGuideView = deps.UserGuideView;',
          loader: 'js',
        };
      }
      return {
        contents: `module.exports = window.__CENDANA_PRIVATE_HOST_DEPS__.${key};`,
        loader: 'js',
      };
    });
  },
};

export async function buildFounderPrivateBundle() {
  fs.mkdirSync(outDir, { recursive: true });
  const result = await esbuild.build({
    entryPoints: [path.resolve(rootDir, 'src/private/index.ts')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    jsx: 'transform',
    jsxFactory: 'React.createElement',
    jsxFragment: 'React.Fragment',
    outfile: outFile,
    minify: true,
    sourcemap: false,
    loader: {
      '.jpg': 'dataurl',
      '.jpeg': 'dataurl',
      '.png': 'dataurl',
      '.webp': 'dataurl',
      '.svg': 'dataurl',
    },
    plugins: [founderEmblemPlugin, imperialMaterialsPlugin, hostExternalsPlugin],
  });
  return { outFile, result };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  buildFounderPrivateBundle()
    .then(({ outFile: built }) => {
      const stat = fs.statSync(built);
      console.log(`[Private Build] Built Founder private bundle: ${built} (${stat.size} bytes)`);
    })
    .catch((err) => {
      console.error('[Private Build] Failed:', err);
      process.exit(1);
    });
}
