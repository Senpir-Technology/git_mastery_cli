import axios, { AxiosInstance } from "axios";
import { getAuthToken, getApiUrl } from "../auth/storage";

let apiClient: AxiosInstance | null = null;
let apiClientBaseUrl: string | null = null;

async function getApiClient(): Promise<AxiosInstance> {
  const baseURL = await getApiUrl();

  if (!apiClient || apiClientBaseUrl !== baseURL) {
    apiClient = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    apiClientBaseUrl = baseURL;

    // Add request interceptor to include auth token
    apiClient.interceptors.request.use((config) => {
      const token = getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Add response interceptor for error handling
    apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          const hadAuthHeader = !!error.config?.headers?.Authorization;
          // Only rewrite auth errors when we actually sent a bearer token.
          // This keeps unauthenticated endpoints (e.g. OTP login) able to return useful 401s.
          if (hadAuthHeader) {
            throw new Error("Authentication failed. Please login again with: gitmastery login");
          }
        }
        throw error;
      }
    );
  }

  return apiClient;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export interface LessonResponse {
  id: string;
  title: string;
  type: string;
  content: {
    instructions?: string;
    command?: string;
    expectedOutput?: string;
    expectedPattern?: string;
    checks?: Array<{
      type: string;
      [key: string]: any;
    }>;
  };
}

export interface VerificationResponse {
  passed: boolean;
  message: string;
  completedLessons?: string[];
}

export interface CompleteLessonResponse {
  success: boolean;
  completedLessons?: string[];
}

export const api = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const client = await getApiClient();
    const response = await client.post<LoginResponse>("/auth/login", {
      email,
      password,
    });
    return response.data;
  },

  async otpLogin(otp: string): Promise<LoginResponse> {
    const client = await getApiClient();
    const response = await client.post<LoginResponse>("/auth/otp/login", { otp });
    return response.data;
  },

  async getLesson(lessonId: string): Promise<LessonResponse> {
    const client = await getApiClient();
    const response = await client.get<LessonResponse>(`/lessons/${lessonId}`);
    return response.data;
  },

  async verifyExercise(lessonId: string, output: string): Promise<VerificationResponse> {
    const client = await getApiClient();
    const response = await client.post<VerificationResponse>(
      `/progress/verify-exercise/${lessonId}`,
      { output }
    );
    return response.data;
  },

  async completeLesson(lessonId: string, output?: string): Promise<CompleteLessonResponse> {
    const client = await getApiClient();
    const response = await client.post<CompleteLessonResponse>(
      `/progress/complete/${lessonId}`,
      output ? { output } : {}
    );
    return response.data;
  },
};
