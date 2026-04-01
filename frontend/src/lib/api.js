const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const GRAPHQL_URL = `${API_URL}/graphql`;
const REFRESH_URL = `${API_URL}/api/auth/refresh`;
const LOGOUT_URL = `${API_URL}/api/auth/logout`;

export { API_URL, GRAPHQL_URL, REFRESH_URL, LOGOUT_URL };

export async function gqlRequest(query, variables = {}, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors?.length) throw new Error(body.errors[0].message);
  return body.data;
}

export async function silentRefresh() {
  const res = await fetch(REFRESH_URL, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.accessToken || !data?.user) return null;
  return { accessToken: data.accessToken, user: data.user };
}

export async function logout(token) {
  await fetch(LOGOUT_URL, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}
