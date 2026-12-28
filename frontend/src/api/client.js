import axios from 'axios';

// Vite proxies /api to FastAPI on :8000; set VITE_API_BASE to use another server
const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

export const fetchHealth = async () => {
  const res = await api.get('/health');
  return res.data;
};

export const fetchOverview = async (rolePolicy = 'primary') => {
  const res = await api.get('/overview', { params: { role_policy: rolePolicy } });
  return res.data;
};

export const searchDrugs = async (query, limit = 25) => {
  const res = await api.get('/drugs', { params: { q: query, limit } });
  return res.data;
};

export const searchBrands = async (query) => {
  const res = await api.get('/brands', { params: { q: query } });
  return res.data.items;
};

export const searchReactions = async (query, limit = 5) => {
  const res = await api.get('/reactions', { params: { q: query, limit } });
  return res.data;
};

export const fetchConditions = async () => {
  const res = await api.get('/conditions');
  return res.data.items;
};

export const fetchCondition = async (id) => {
  const res = await api.get(`/conditions/${encodeURIComponent(id)}`);
  return res.data;
};

export const fetchDrugDetail = async (drugId, rolePolicy = 'primary', topReactions = 100) => {
  const res = await api.get(`/drugs/${encodeURIComponent(drugId)}`, {
    params: { role_policy: rolePolicy, top_reactions: topReactions }
  });
  return res.data;
};

export const fetchSignals = async ({
  rolePolicy = 'primary',
  drug = null,
  reaction = null,
  exactReaction = false,
  hideIssues = false,
  status = 'POTENTIAL_SIGNAL',
  minCases = 0,
  minBackground = 0,
  sortBy = 'ROR_CI_lower',
  descending = true,
  limit = 200,
  offset = 0
} = {}) => {
  const params = {
    role_policy: rolePolicy,
    min_cases: minCases,
    min_background: minBackground,
    sort_by: sortBy,
    descending,
    limit,
    offset
  };
  if (drug) params.drug = drug;
  if (hideIssues) params.exclude_product_issues = true;
  if (reaction) Object.assign(params, { reaction, exact_reaction: exactReaction });
  if (status === 'STANDS_OUT') params.stands_out = true;
  else if (status && status !== 'All') params.status = status;

  const res = await api.get('/signals', { params });
  return res.data;
};

export const fetchSignalDetail = async (drugId, reactionId, rolePolicy = 'primary') => {
  const res = await api.get(`/signals/${encodeURIComponent(drugId)}/${encodeURIComponent(reactionId)}`, {
    params: { role_policy: rolePolicy }
  });
  return res.data;
};

export const fetchTrends = async (drug = null, reaction = null) => {
  const params = {};
  if (drug) params.drug = drug;
  if (reaction) params.reaction = reaction;
  const res = await api.get('/trends', { params });
  return res.data;
};

export const fetchCombinations = async (drug = null, status = 'POTENTIAL_SIGNAL', limit = 100, includeUnreliable = false) => {
  const params = { limit, include_unreliable: includeUnreliable };
  if (drug) params.drug = drug;
  if (status && status !== 'All') params.status = status;
  const res = await api.get('/combinations', { params });
  return res.data;
};

export const fetchQualityReport = async () => {
  const res = await api.get('/data-quality');
  return res.data;
};

export default api;
