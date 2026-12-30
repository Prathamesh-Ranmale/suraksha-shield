/**
 * Phase 13 — MCP Tool Registry Adapter
 *
 * Calls authorized backend HTTP APIs (/api/v1) using a caller-supplied JWT token
 * rather than accessing MongoDB directly. Ready to mount in @modelcontextprotocol/sdk
 * once connected to an AI client (Claude, Codex, etc.).
 */
const DEFAULT_API_BASE = process.env.API_BASE_URL || 'http://localhost:5000/api/v1';

const MCP_TOOL_DEFINITIONS = [
  { name: 'search_policies', method: 'GET', path: '/policies/search', role: 'public' },
  { name: 'get_policy_details', method: 'GET', path: '/policies/:id', role: 'public' },
  { name: 'get_provider_details', method: 'GET', path: '/providers/:id', role: 'public' },
  { name: 'get_policy_documents', method: 'GET', path: '/documents', role: 'public' },
  { name: 'recommend_policies', method: 'POST', path: '/recommendations', role: 'customer' },
  { name: 'get_recommendation_history', method: 'GET', path: '/recommendations/history', role: 'customer' },
  { name: 'compare_policies', method: 'POST', path: '/comparisons', role: 'customer' },
  { name: 'get_saved_policies', method: 'GET', path: '/saved-policies', role: 'customer' },
  { name: 'create_policy', method: 'POST', path: '/policies', role: 'admin' },
  { name: 'update_policy', method: 'PUT', path: '/policies/:id', role: 'admin' },
  { name: 'deactivate_policy', method: 'PATCH', path: '/policies/:id/status', role: 'admin' },
  { name: 'get_recommendation_analytics', method: 'GET', path: '/admin/analytics', role: 'admin' },
];

async function invokeMcpTool(toolName, { params = {}, query = {}, body = null, token = null, apiBase = DEFAULT_API_BASE } = {}) {
  const tool = MCP_TOOL_DEFINITIONS.find((t) => t.name === toolName);
  if (!tool) {
    throw new Error(`Unknown MCP tool: ${toolName}`);
  }
  if (tool.role !== 'public' && !token) {
    throw new Error(`Authorization token is required to invoke "${toolName}".`);
  }

  let resolvedPath = tool.path;
  for (const [k, v] of Object.entries(params)) {
    resolvedPath = resolvedPath.replace(`:${k}`, encodeURIComponent(String(v)));
  }

  const url = new URL(`${apiBase}${resolvedPath}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url.toString(), {
    method: tool.method,
    headers,
    body: body && tool.method !== 'GET' ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Tool "${toolName}" failed with status ${res.status}`);
    err.statusCode = res.status;
    err.response = data;
    throw err;
  }
  return data;
}

module.exports = { MCP_TOOL_DEFINITIONS, invokeMcpTool };
