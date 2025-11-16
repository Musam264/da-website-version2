/**
 * API 호출을 위한 유틸리티 함수
 * 개발 환경에서는 프록시를 통해 자동으로 FastAPI 서버로 요청이 전달됩니다
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

/**
 * 토큰 가져오기
 */
export const getToken = () => {
  return localStorage.getItem('auth_token');
};

/**
 * 토큰 저장
 */
export const setToken = (token) => {
  localStorage.setItem('auth_token', token);
};

/**
 * 토큰 제거
 */
export const removeToken = () => {
  localStorage.removeItem('auth_token');
};

/**
 * 기본 API 요청 함수
 * @param {string} endpoint - API 엔드포인트 (예: '/health')
 * @param {object} options - fetch 옵션
 * @returns {Promise} API 응답
 */
export const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  // 토큰이 있으면 Authorization 헤더에 추가
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const defaultOptions = {
    headers,
    ...options,
  };

  try {
    const response = await fetch(url, defaultOptions);
    
    if (!response.ok) {
      // 401 Unauthorized인 경우 토큰 제거
      if (response.status === 401) {
        removeToken();
      }
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.detail || errorData.message || `API Error: ${response.status} ${response.statusText}`;
      const error = new Error(errorMessage);
      error.status = response.status;
      error.message = errorMessage; // 명시적으로 메시지 설정
      console.error(`API Error [${response.status}]:`, errorMessage);
      throw error;
    }
    
    return await response.json();
  } catch (error) {
    // 네트워크 오류인 경우
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      console.error('Network Error: 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.');
      const networkError = new Error('서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.');
      networkError.status = 0;
      throw networkError;
    }
    console.error('API Request Error:', error);
    throw error;
  }
};

/**
 * GET 요청
 * @param {string} endpoint - API 엔드포인트
 * @returns {Promise} API 응답
 */
export const get = (endpoint) => {
  return apiRequest(endpoint, { method: 'GET' });
};

/**
 * POST 요청
 * @param {string} endpoint - API 엔드포인트
 * @param {object} data - 요청 데이터
 * @returns {Promise} API 응답
 */
export const post = (endpoint, data) => {
  return apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

/**
 * PUT 요청
 * @param {string} endpoint - API 엔드포인트
 * @param {object} data - 요청 데이터
 * @returns {Promise} API 응답
 */
export const put = (endpoint, data) => {
  return apiRequest(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

/**
 * DELETE 요청
 * @param {string} endpoint - API 엔드포인트
 * @returns {Promise} API 응답
 */
export const del = (endpoint) => {
  return apiRequest(endpoint, { method: 'DELETE' });
};

/**
 * 헬스 체크 API 호출
 * @returns {Promise} 서버 상태
 */
export const healthCheck = () => {
  return get('/health');
};

