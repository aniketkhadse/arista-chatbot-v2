import axios from "axios";

const CAREERS_URL = "https://aristasystems.in/careers/";

// Multiple CORS proxies for reliability
const CORS_PROXIES = [
  "https://api.allorigins.win/raw?url=",
  "https://api.codetabs.com/v1/proxy?quest=",
];

// Cache for job data with proper initialization
let jobCache = {
  data: null,
  lastUpdated: null,
  isUpdating: false,
  lastFetchAttempt: null,
  fetchAttempts: 0,
};

const CACHE_DURATION = 60 * 60 * 1000; // 1 hour cache
const MIN_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes minimum between fetches
const MAX_FETCH_ATTEMPTS = 3;

// Enhanced mock job data as fallback
const MOCK_JOBS = [
  {
    title: "Sr. PHP Developer",
    type: "Full-Time",
    experience: "3-7 years",
    location: "Nagpur",
    qualification: "Any Graduate",
    vacancies: "01",
    salary: "Best in industry",
    skills: ["PHP", "Laravel", "MySQL", "REST APIs", "MVC Architecture"],
    applyLink: "https://aristasystems.in/careers/",
    lastUpdated: new Date().toISOString(),
  },
  {
    title: "Front End Developer",
    type: "Full-Time",
    experience: "3-7 years",
    location: "Nagpur",
    qualification: "B.Tech/B.E., M.Tech",
    vacancies: "01",
    salary: "Best in industry",
    skills: [
      "React",
      "JavaScript",
      "HTML5",
      "CSS3",
      "Responsive Design",
      "Tailwind CSS",
    ],
    applyLink: "https://aristasystems.in/careers/",
    lastUpdated: new Date().toISOString(),
  },
  {
    title: "Digital Marketing Specialist",
    type: "Full-Time",
    experience: "2-5 years",
    location: "Nagpur",
    qualification: "Any Graduate",
    vacancies: "02",
    salary: "Best in industry",
    skills: [
      "SEO",
      "Social Media Marketing",
      "Google Ads",
      "Content Marketing",
      "Analytics",
    ],
    applyLink: "https://aristasystems.in/careers/",
    lastUpdated: new Date().toISOString(),
  },
];

export const fetchJobOpenings = async (forceRefresh = false) => {
  // Return cached data if still valid and not forced to refresh
  if (
    !forceRefresh &&
    jobCache.data &&
    jobCache.lastUpdated &&
    Date.now() - jobCache.lastUpdated < CACHE_DURATION
  ) {
    console.log("Returning cached job data");
    return jobCache.data;
  }

  // Check if we've tried too many times recently
  if (
    !forceRefresh &&
    jobCache.lastFetchAttempt &&
    Date.now() - jobCache.lastFetchAttempt < MIN_REFRESH_INTERVAL &&
    jobCache.fetchAttempts >= MAX_FETCH_ATTEMPTS
  ) {
    console.log("Too many fetch attempts, returning cached or mock data");
    return jobCache.data || MOCK_JOBS;
  }

  // Prevent multiple simultaneous updates
  if (jobCache.isUpdating) {
    console.log("Update already in progress");
    return jobCache.data || MOCK_JOBS;
  }

  jobCache.isUpdating = true;
  jobCache.lastFetchAttempt = Date.now();
  jobCache.fetchAttempts++;

  try {
    console.log("Fetching job openings...");

    let html = null;
    let successfulProxy = null;

    // Try each CORS proxy
    for (const proxy of CORS_PROXIES) {
      try {
        const proxyUrl = proxy + encodeURIComponent(CAREERS_URL);
        console.log(`Trying proxy: ${proxy}`);

        const response = await axios.get(proxyUrl, {
          timeout: 10000, // Reduced timeout for faster failover
          headers: {
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          },
        });

        if (response.data && response.status === 200) {
          html = response.data;
          successfulProxy = proxy;
          console.log(`Success with proxy: ${proxy}`);
          break;
        }
      } catch (proxyError) {
        console.log(`Proxy ${proxy} failed:`, proxyError.message);
        continue;
      }
    }

    let jobs = [];

    if (html) {
      // Parse the HTML if we got it
      jobs = parseJobOpenings(html);
      console.log(`Parsed ${jobs.length} jobs from website`);
    }

    // Use mock data if parsing failed or returned empty
    if (jobs.length === 0) {
      console.log("No jobs parsed, using mock data");
      jobs = MOCK_JOBS;
    }

    // Update cache
    jobCache = {
      data: jobs,
      lastUpdated: Date.now(),
      isUpdating: false,
      lastFetchAttempt: jobCache.lastFetchAttempt,
      fetchAttempts: 0, // Reset on success
    };

    console.log(`Job cache updated with ${jobs.length} openings`);
    return jobs;
  } catch (error) {
    console.error("Error fetching job openings:", error);
    jobCache.isUpdating = false;

    // Return cached data if available, otherwise mock data
    return jobCache.data || MOCK_JOBS;
  }
};

const parseJobOpenings = (html) => {
  const jobs = [];

  try {
    // Create a temporary DOM parser
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Find all job containers
    const jobContainers = doc.querySelectorAll(
      ".dark-border-around-contents, .job-listing, .career-item"
    );

    if (jobContainers.length === 0) {
      console.log("No job containers found with standard selectors");
      return [];
    }

    jobContainers.forEach((container) => {
      try {
        // Extract job title
        const titleElement = container.querySelector(
          "h4.elementor-heading-title, h3, .job-title, .career-title"
        );
        const title = titleElement ? titleElement.textContent.trim() : "";

        if (!title) {
          console.log("Skipping container - no title found");
          return;
        }

        // Extract job type and experience
        const detailsElement = container.querySelector(
          ".desig-details h2, .job-details, .career-details"
        );
        const details = detailsElement
          ? detailsElement.textContent.trim()
          : "Full-Time";

        // Extract key details from the list
        const detailsList = container.querySelectorAll(
          ".read-more-container li, .job-details li, ul li"
        );

        const jobDetails = {
          type: "Full-Time",
          location: "Nagpur",
          qualification: "Any Graduate",
          experience: "2+ years",
          vacancies: "01",
          salary: "Best in industry",
          skills: [],
        };

        detailsList.forEach((li) => {
          const text = li.textContent.trim();

          if (
            text.includes("No of Vacancies:") ||
            text.includes("Vacancies:")
          ) {
            jobDetails.vacancies = text
              .replace(/No of Vacancies:|Vacancies:/gi, "")
              .trim();
          } else if (text.includes("Experience:")) {
            jobDetails.experience = text.replace("Experience:", "").trim();
          } else if (
            text.includes("Job Location:") ||
            text.includes("Location:")
          ) {
            jobDetails.location = text
              .replace(/Job Location:|Location:/gi, "")
              .trim();
          } else if (text.includes("Qualification:")) {
            jobDetails.qualification = text
              .replace("Qualification:", "")
              .trim();
          } else if (text.includes("Salary:")) {
            jobDetails.salary = text.replace("Salary:", "").trim();
          } else if (
            text.includes("Skills:") ||
            text.includes("Required Skills:")
          ) {
            const skillsText = text
              .replace(/Skills:|Required Skills:/gi, "")
              .trim();
            jobDetails.skills = skillsText
              .split(",")
              .map((s) => s.trim())
              .filter((s) => s);
          }
        });

        // Extract job type from details if present
        if (details.toLowerCase().includes("full-time")) {
          jobDetails.type = "Full-Time";
        } else if (details.toLowerCase().includes("part-time")) {
          jobDetails.type = "Part-Time";
        } else if (details.toLowerCase().includes("contract")) {
          jobDetails.type = "Contract";
        }

        jobs.push({
          title,
          ...jobDetails,
          applyLink: CAREERS_URL,
          lastUpdated: new Date().toISOString(),
        });

        console.log(`Parsed job: ${title}`);
      } catch (error) {
        console.error("Error parsing job container:", error);
      }
    });
  } catch (error) {
    console.error("Error parsing HTML:", error);
  }

  return jobs;
};

// Force refresh jobs (can be called manually)
export const refreshJobs = async () => {
  console.log("Force refreshing jobs...");
  jobCache.fetchAttempts = 0; // Reset attempt counter
  return await fetchJobOpenings(true);
};

// Initialize job fetching on import with delay to not block initial load
setTimeout(() => {
  console.log("Initial job fetch starting...");
  fetchJobOpenings();
}, 2000);

// Auto-refresh job data every hour
setInterval(() => {
  console.log("Auto-refresh triggered");
  fetchJobOpenings(true);
}, 60 * 60 * 1000); // 1 hour

// Getters for accessing cached data
export const getJobOpenings = () => {
  // If cache is stale but we have data, return it and trigger background refresh
  if (
    jobCache.data &&
    jobCache.lastUpdated &&
    Date.now() - jobCache.lastUpdated > CACHE_DURATION &&
    !jobCache.isUpdating
  ) {
    console.log("Cache stale, triggering background refresh");
    fetchJobOpenings(true);
  }

  return jobCache.data || MOCK_JOBS;
};

export const getLastUpdated = () => {
  return jobCache.lastUpdated || Date.now();
};

// Get cache status for debugging
export const getCacheStatus = () => {
  return {
    hasData: !!jobCache.data,
    lastUpdated: jobCache.lastUpdated,
    isUpdating: jobCache.isUpdating,
    cacheAge: jobCache.lastUpdated ? Date.now() - jobCache.lastUpdated : null,
    isStale: jobCache.lastUpdated
      ? Date.now() - jobCache.lastUpdated > CACHE_DURATION
      : true,
    jobCount: jobCache.data ? jobCache.data.length : 0,
  };
};
