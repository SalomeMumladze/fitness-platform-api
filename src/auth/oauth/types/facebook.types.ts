export interface FacebookTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
}

export interface FacebookDebugTokenResponse {
  data: {
    app_id: string;
    user_id: string;
    is_valid: boolean;
    expires_at?: number;
    scopes?: string[];
  };
}

export interface FacebookProfileResponse {
  id: string;
  email?: string;
  first_name?: string;
  last_name?: string;

  picture?: {
    data: {
      url: string;
      is_silhouette: boolean;
    };
  };
}
