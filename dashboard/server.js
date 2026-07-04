const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

const PORT = 3333;
const PROJECT_ROOT = path.join(__dirname, '..');
const CLAUDE_DIR = path.join(PROJECT_ROOT, '.claude');
const USER_CLAUDE_DIR = path.join(process.env.USERPROFILE || process.env.HOME || '', '.claude');

function getProjectDirName(p) {
  return p.replace(/:/g, '-').replace(/[/\\]/g, '-');
}

function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const result = {};
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      result[key] = val;
    }
  }
  return result;
}

function getAgents() {
  const dir = path.join(CLAUDE_DIR, 'agents');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md'))
    .map(file => {
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      const fm = parseFrontmatter(content);
      const body = content.replace(/^---[\s\S]*?---\n/, '').trim();
      const firstLine = body.split('\n').find(l => l.startsWith('You are')) || body.split('\n')[0];
      return {
        name: fm.name || file.replace('.md', ''),
        model: fm.model || 'sonnet',
        color: fm.color || 'blue',
        memory: fm.memory || 'none',
        description: firstLine.slice(0, 160)
      };
    });
}

function readJSON(filePath) {
  if (!fs.existsSync(filePath)) return {};
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); }
  catch { return {}; }
}

function getHooksAndPermissions() {
  const sources = [
    { file: path.join(USER_CLAUDE_DIR, 'settings.json'), label: 'global' },
    { file: path.join(CLAUDE_DIR, 'settings.json'), label: 'project' },
    { file: path.join(CLAUDE_DIR, 'settings.local.json'), label: 'local' },
  ];
  const hooks = [];
  const allow = [];
  const deny = [];
  for (const { file, label } of sources) {
    const data = readJSON(file);
    if (data.hooks) {
      for (const [event, handlers] of Object.entries(data.hooks)) {
        for (const handler of handlers) {
          for (const h of (handler.hooks || [])) {
            hooks.push({ event, type: h.type, command: h.command || h.prompt || '', source: label });
          }
        }
      }
    }
    if (data.permissions) {
      for (const rule of (data.permissions.allow || [])) allow.push({ rule, source: label });
      for (const rule of (data.permissions.deny || [])) deny.push({ rule, source: label });
    }
  }
  return { hooks, allow, deny };
}

function git(...args) {
  const r = spawnSync('git', args, { cwd: PROJECT_ROOT, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr || r.stdout || 'git failed');
  return r.stdout.trim();
}

function getGitInfo() {
  try {
    const branch = git('branch', '--show-current');
    const raw = git('log', '--oneline', '-6', '--format=%h\t%s\t%cr');
    const commits = raw.split('\n').filter(Boolean).map(l => {
      const parts = l.split('\t');
      return { hash: parts[0], msg: parts[1], time: parts[2] };
    });
    const statusOut = git('status', '--short');
    const changedFiles = statusOut ? statusOut.split('\n').filter(Boolean).length : 0;
    return { branch, commits, changedFiles };
  } catch (e) {
    return { branch: 'unknown', commits: [], changedFiles: 0 };
  }
}

function getTokenUsage() {
  try {
    const projectKey = getProjectDirName(PROJECT_ROOT);
    const projectDir = path.join(USER_CLAUDE_DIR, 'projects', projectKey);
    if (!fs.existsSync(projectDir)) return null;

    let totalInput = 0, totalOutput = 0, totalCacheRead = 0, totalCacheCreate = 0, totalMessages = 0;
    const sessions = [];

    const files = fs.readdirSync(projectDir).filter(f => f.endsWith('.jsonl'));
    for (const file of files) {
      const content = fs.readFileSync(path.join(projectDir, file), 'utf8');
      let sInput = 0, sOutput = 0, sCacheRead = 0, sCacheCreate = 0, sMessages = 0;
      let firstTs = null, lastTs = null;

      for (const line of content.split('\n')) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.type === 'assistant' && msg.message?.usage) {
            const u = msg.message.usage;
            sInput += u.input_tokens || 0;
            sOutput += u.output_tokens || 0;
            sCacheRead += u.cache_read_input_tokens || 0;
            sCacheCreate += u.cache_creation_input_tokens || 0;
            sMessages++;
            if (!firstTs) firstTs = msg.timestamp;
            lastTs = msg.timestamp;
          }
        } catch {}
      }

      if (sMessages > 0) {
        totalInput += sInput;
        totalOutput += sOutput;
        totalCacheRead += sCacheRead;
        totalCacheCreate += sCacheCreate;
        totalMessages += sMessages;
        sessions.push({ id: file.replace('.jsonl', '').slice(0, 8), messages: sMessages, input: sInput + sCacheRead + sCacheCreate, output: sOutput, started: firstTs, last: lastTs });
      }
    }

    sessions.sort((a, b) => new Date(b.last) - new Date(a.last));
    return { totalInput, totalOutput, totalCacheRead, totalCacheCreate, totalMessages, sessions: sessions.slice(0, 6) };
  } catch {
    return null;
  }
}

const SKILLS = [
  { name: 'update-config', icon: '⚙️', category: 'config', description: 'Configure hooks, permissions, settings.json' },
  { name: 'keybindings-help', icon: '⌨️', category: 'config', description: 'Customize keyboard shortcuts' },
  { name: 'simplify', icon: '✨', category: 'quality', description: 'Review code for reuse and efficiency' },
  { name: 'fewer-permission-prompts', icon: '🔓', category: 'config', description: 'Add allowlist to reduce permission prompts' },
  { name: 'loop', icon: '🔄', category: 'automation', description: 'Run recurring prompts on an interval' },
  { name: 'schedule', icon: '📅', category: 'automation', description: 'Schedule remote agents with cron' },
  { name: 'claude-api', icon: '🤖', category: 'ai', description: 'Build and debug Claude API apps' },
  { name: 'init', icon: '📝', category: 'docs', description: 'Initialize CLAUDE.md documentation' },
  { name: 'review', icon: '👁️', category: 'quality', description: 'Review a pull request' },
  { name: 'security-review', icon: '🔒', category: 'quality', description: 'Security review of branch changes' },
];

const BUILT_IN_AGENTS = [
  { name: 'claude-code-guide', model: 'sonnet', color: 'blue', description: 'Questions about Claude Code CLI features, API, and Agent SDK', builtin: true },
  { name: 'Explore', model: 'sonnet', color: 'cyan', description: 'Fast read-only search agent for locating code', builtin: true },
  { name: 'general-purpose', model: 'sonnet', color: 'gray', description: 'General-purpose research and multi-step tasks', builtin: true },
  { name: 'Plan', model: 'sonnet', color: 'purple', description: 'Software architect for designing implementation plans', builtin: true },
  { name: 'statusline-setup', model: 'sonnet', color: 'orange', description: 'Configure Claude Code status line setting', builtin: true },
];

function getData() {
  const projectAgents = getAgents();
  const agents = [...BUILT_IN_AGENTS, ...projectAgents.map(a => ({ ...a, builtin: false }))];
  const { hooks, allow, deny } = getHooksAndPermissions();
  const git = getGitInfo();
  const tokens = getTokenUsage();
  return {
    agents,
    skills: SKILLS,
    hooks,
    allow,
    deny,
    git,
    tokens,
    project: { name: 'SyndicPro', root: PROJECT_ROOT },
    timestamp: new Date().toISOString()
  };
}

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const pathname = req.url.split('?')[0];

  if (pathname === '/api/data') {
    try {
      const data = getData();
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  const filePath = path.join(__dirname, 'public', pathname === '/' ? 'index.html' : pathname);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'text/plain' });
    res.end(fs.readFileSync(filePath));
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log('\n  Command Center → http://localhost:' + PORT + '\n');
});
