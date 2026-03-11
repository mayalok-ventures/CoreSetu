export async function onRequest(context) {
  const url = new URL(context.request.url);
  const backendBase = context.env.BACKEND_URL || 'http://coreset-api-alb-2142716096.ap-south-1.elb.amazonaws.com';
  const backendPath = url.pathname.replace('/api', '') || '/';
  const backendUrl = `${backendBase}${backendPath}${url.search}`;

  // Handle CORS preflight
  if (context.request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': url.origin,
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  // Forward request to backend
  const headers = new Headers(context.request.headers);
  headers.delete('host');

  const response = await fetch(backendUrl, {
    method: context.request.method,
    headers,
    body: context.request.method !== 'GET' && context.request.method !== 'HEAD' ? context.request.body : undefined,
  });

  // Return response with CORS headers
  const newResponse = new Response(response.body, response);
  newResponse.headers.set('Access-Control-Allow-Origin', url.origin);
  newResponse.headers.set('Access-Control-Allow-Credentials', 'true');
  return newResponse;
}
