// Cloudflare Worker for API Proxy
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Only proxy API requests
    if (url.pathname.startsWith('/api/')) {
      // Remove /api prefix and proxy to backend
      const backendUrl = `http://coreset-api-alb-2142716096.ap-south-1.elb.amazonaws.com${url.pathname.replace('/api', '')}${url.search}`;
      
      // Create new request with same method, headers, and body
      const backendRequest = new Request(backendUrl, {
        method: request.method,
        headers: request.headers,
        body: request.body,
      });
      
      // Add CORS headers
      const response = await fetch(backendRequest);
      const newResponse = new Response(response.body, response);
      
      newResponse.headers.set('Access-Control-Allow-Origin', 'https://coresetu.com');
      newResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      newResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      newResponse.headers.set('Access-Control-Allow-Credentials', 'true');
      
      return newResponse;
    }
    
    // For non-API requests, return 404
    return new Response('Not Found', { status: 404 });
  }
};
