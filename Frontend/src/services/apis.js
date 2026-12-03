const VITE_BASE_URL = import.meta.env.VITE_BASE_URL || "http://localhost:5000";
export const BASE_URL = VITE_BASE_URL + "/api";
// Note: BASE_URL console.log removed to avoid leaking server address in production

export const authEndpoints = {
  SEND_OTP_API: `${BASE_URL}/auth/send-otp`,
  VERIFY_OTP_API: `${BASE_URL}/auth/verify-otp`,
  REGISTER_API: `${BASE_URL}/auth/register`,
  LOGIN_API: `${BASE_URL}/auth/login`,
  LOGOUT_API: `${BASE_URL}/auth/logout`,
  GET_CURRENT_USER_API: `${BASE_URL}/auth/me`,
  AGE_POLICY_API: `${BASE_URL}/auth/age-policy`,
  AGE_VERIFICATION_API: `${BASE_URL}/auth/age-verification`,
  HEALTH_CHECK_API: `${BASE_URL}/health`,
};

export const accountEndpoints = {
  DELETE_ACCOUNT_CHALLENGE_API: `${BASE_URL}/account/deletion-challenge`,
  DELETE_ACCOUNT_API: `${BASE_URL}/account`,
};

export const contactEndpoints = {
  CONTACT_US_API: `${BASE_URL}/contact`,
};

export const profileEndpoints = {
  GET_PROFILE_API: `${BASE_URL}/profile`,
  UPDATE_PROFILE_API: `${BASE_URL}/profile`,
  UPDATE_PERSONAL_INFO_API: `${BASE_URL}/profile/personal`,
  UPDATE_PROFESSIONAL_INFO_API: `${BASE_URL}/profile/professional`,
  UPDATE_EDUCATION_API: `${BASE_URL}/profile/education`,
  UPDATE_CERTIFICATES_API: `${BASE_URL}/profile/certificates`,
  UPDATE_ACHIEVEMENTS_API: `${BASE_URL}/profile/achievements`,
  UPLOAD_PROFILE_PICTURE_API: `${BASE_URL}/profile/upload-picture`,
  DELETE_PROFILE_PICTURE_API: `${BASE_URL}/profile/picture`,
};

export const interviewEndpoints = {
  // Match your backend routes
  CREATE_INTERVIEW_API: BASE_URL + "/interview/create",
  START_INTERVIEW_API: BASE_URL + "/interview/:interviewId/start",
  SUBMIT_ANSWER_API: BASE_URL + "/interview/:interviewId/answer",
  GET_HINT_API: BASE_URL + "/interview/:interviewId/hint/:questionId",
  ANALYZE_EMOTION_API: BASE_URL + "/interview/:interviewId/emotion",
  COMPLETE_INTERVIEW_API: BASE_URL + "/interview/:interviewId/complete",
  GET_RESULTS_API: `${BASE_URL}/interview/:interviewId/results`,
  // or if you have a separate detailed results endpoint:
  GET_DETAILED_RESULTS_API: `${BASE_URL}/interview/:interviewId/detailed-results`,
  GET_HISTORY_API: BASE_URL + "/interview/history",
  START_CONVERSATION_API:
    BASE_URL + "/interview/:interviewId/start-conversation",
  // Helper: builds the GET interview URL for a specific ID
  GET_INTERVIEW_API: (interviewId) => `${BASE_URL}/interviews/${interviewId}`,
};

export const careerEndpoints = {
  GET_JOBS_API: `${BASE_URL}/career/jobs`,
  GET_JOB_API: `${BASE_URL}/career/jobs/:id`,
  GET_RESOURCES_API: `${BASE_URL}/career/resources`,
  GET_FEATURED_API: `${BASE_URL}/career/featured`,
};

export const analyticsEndpoints = {
  GET_USER_ANALYTICS_API: `${BASE_URL}/analytics`,
  GET_SKILL_RADAR_API: `${BASE_URL}/analytics/skills`,
};
