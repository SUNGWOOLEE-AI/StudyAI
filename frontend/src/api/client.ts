const BASE_URL = '/api';

const getHeaders = () => {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
    };
    const token = localStorage.getItem('token');
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

const handleResponse = async (response: Response) => {
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || 'API Request Failed');
    }
    return { data };
};

const client = {
    get: async (endpoint: string, config?: any) => {
        const headers = { ...getHeaders(), ...(config?.headers || {}) };
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: 'GET',
            headers: headers as any,
        });
        return handleResponse(response);
    },
    post: async (endpoint: string, body: any, config?: any) => {
        const headers = { ...getHeaders(), ...(config?.headers || {}) };
        let requestBody = body;

        if (body instanceof FormData) {
            delete headers['Content-Type'];
        } else {
            requestBody = JSON.stringify(body);
        }

        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: headers as any,
            body: requestBody,
        });

        if (config?.onUploadProgress) {
            config.onUploadProgress({ loaded: 1, total: 1 });
        }

        return handleResponse(response);
    }
};

export default client;
