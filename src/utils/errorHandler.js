// Error types for better error handling
export const ErrorTypes = {
  API_KEY_MISSING: "API_KEY_MISSING",
  RATE_LIMIT: "RATE_LIMIT",
  NETWORK_ERROR: "NETWORK_ERROR",
  AI_SERVICE_ERROR: "AI_SERVICE_ERROR",
  JOB_FETCH_ERROR: "JOB_FETCH_ERROR",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
};

// User-friendly error messages
export const getErrorMessage = (errorType, details = "") => {
  const messages = {
    [ErrorTypes.API_KEY_MISSING]:
      "The chatbot is currently unavailable due to configuration issues. Please contact our team at info@aristasystems.in",

    [ErrorTypes.RATE_LIMIT]:
      "You're sending messages too quickly. Please wait a moment before trying again.",

    [ErrorTypes.NETWORK_ERROR]:
      "Unable to connect to our servers. Please check your internet connection and try again.",

    [ErrorTypes.AI_SERVICE_ERROR]:
      "I'm experiencing technical difficulties right now. Our team has been notified. You can also reach us directly at info@aristasystems.in or (+91) 702-8001-906",

    [ErrorTypes.JOB_FETCH_ERROR]:
      "Unable to fetch current job openings. Please visit https://aristasystems.in/careers/ directly, or try again in a moment.",

    [ErrorTypes.UNKNOWN_ERROR]:
      "Something went wrong. Please try again or contact us at info@aristasystems.in if the issue persists.",
  };

  return messages[errorType] || messages[ErrorTypes.UNKNOWN_ERROR];
};

// Classify errors
export const classifyError = (error) => {
  if (!error) return ErrorTypes.UNKNOWN_ERROR;

  const errorMessage = error.message || error.toString();

  if (
    errorMessage.includes("API key") ||
    errorMessage.includes("authentication")
  ) {
    return ErrorTypes.API_KEY_MISSING;
  }

  if (errorMessage.includes("rate limit") || errorMessage.includes("429")) {
    return ErrorTypes.RATE_LIMIT;
  }

  if (
    errorMessage.includes("network") ||
    errorMessage.includes("fetch") ||
    errorMessage.includes("timeout")
  ) {
    return ErrorTypes.NETWORK_ERROR;
  }

  if (errorMessage.includes("Groq") || errorMessage.includes("AI service")) {
    return ErrorTypes.AI_SERVICE_ERROR;
  }

  if (errorMessage.includes("job") || errorMessage.includes("scraper")) {
    return ErrorTypes.JOB_FETCH_ERROR;
  }

  return ErrorTypes.UNKNOWN_ERROR;
};

// Log errors (you can extend this to send to analytics)
export const logError = (error, context = {}) => {
  const errorType = classifyError(error);
  const timestamp = new Date().toISOString();

  console.error("[Chatbot Error]", {
    type: errorType,
    message: error.message || error,
    timestamp,
    context,
    stack: error.stack,
  });

  // TODO: Send to analytics service
  // Example: sendToAnalytics({ errorType, timestamp, context });
};

// Retry utility with exponential backoff
export const retryWithBackoff = async (
  fn,
  maxRetries = 3,
  initialDelay = 1000,
  onRetry = null
) => {
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, attempt);

        if (onRetry) {
          onRetry(attempt + 1, maxRetries, delay);
        }

        console.log(
          `Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
};

// Network status checker
export const checkNetworkStatus = () => {
  return navigator.onLine;
};

// API health check
export const checkAPIHealth = async () => {
  try {
    const response = await fetch("https://api.groq.com/openai/v1/models", {
      method: "HEAD",
      timeout: 5000,
    });
    return response.ok;
  } catch {
    return false;
  }
};

// Format error for display
export const formatErrorForUser = (error) => {
  const errorType = classifyError(error);
  const message = getErrorMessage(errorType);

  return {
    type: errorType,
    message,
    timestamp: new Date().toISOString(),
    canRetry: errorType !== ErrorTypes.API_KEY_MISSING,
    contactInfo: {
      email: "info@aristasystems.in",
      phone: "(+91) 702-8001-906",
      website: "https://aristasystems.in",
    },
  };
};

export default {
  ErrorTypes,
  getErrorMessage,
  classifyError,
  logError,
  retryWithBackoff,
  checkNetworkStatus,
  checkAPIHealth,
  formatErrorForUser,
};
