import { sendToAI } from "./groqService";
import { getJobOpenings, getLastUpdated, refreshJobs } from "./jobScraper";

// Store conversation history in memory
let conversationHistory = [
  {
    role: "system",
    content: "You are a helpful assistant for Arista Systems.",
  },
];

// Track conversation metadata
let conversationMetadata = {
  startTime: Date.now(),
  messageCount: 0,
  lastActivity: Date.now(),
};

export const sendMessage = async (userMessage) => {
  try {
    conversationMetadata.messageCount++;
    conversationMetadata.lastActivity = Date.now();

    // Check if this is a job-related query
    const lowerMessage = userMessage.toLowerCase();
    const isJobQuery =
      lowerMessage.includes("job") ||
      lowerMessage.includes("career") ||
      lowerMessage.includes("opening") ||
      lowerMessage.includes("vacancy") ||
      lowerMessage.includes("vacancies") ||
      lowerMessage.includes("hire") ||
      lowerMessage.includes("hiring") ||
      lowerMessage.includes("position") ||
      lowerMessage.includes("recruitment") ||
      lowerMessage.includes("opportunit") ||
      lowerMessage.includes("apply") ||
      lowerMessage.includes("work with");

    let enhancedMessage = userMessage;

    if (isJobQuery) {
      // Get current job openings
      const jobs = getJobOpenings();
      const lastUpdated = getLastUpdated();

      if (jobs.length > 0) {
        const jobContext = formatJobContext(jobs, lastUpdated);
        enhancedMessage = `${userMessage}\n\n[INTERNAL JOB DATA - Use this to answer the query]:\n${jobContext}`;
      } else {
        // Try to refresh jobs if cache is empty
        console.log("Job cache empty, attempting refresh...");
        await refreshJobs();
        const refreshedJobs = getJobOpenings();

        if (refreshedJobs.length > 0) {
          const jobContext = formatJobContext(refreshedJobs, getLastUpdated());
          enhancedMessage = `${userMessage}\n\n[INTERNAL JOB DATA - Use this to answer the query]:\n${jobContext}`;
        }
      }
    }

    // Add user message to history
    conversationHistory.push({
      role: "user",
      content: enhancedMessage,
    });

    // Get response from AI
    const botResponse = await sendToAI(userMessage, conversationHistory);

    // Add bot response to history
    conversationHistory.push({
      role: "assistant",
      content: botResponse,
    });

    // Manage conversation history length
    // Keep system message + last 18 messages (9 exchanges)
    if (conversationHistory.length > 20) {
      conversationHistory = [
        conversationHistory[0], // Keep system message
        ...conversationHistory.slice(-18), // Keep last 18 messages
      ];
    }

    return botResponse;
  } catch (error) {
    console.error("Chat service error:", error);

    // Fallback with job data if available and it's a job query
    const lowerMessage = userMessage.toLowerCase();
    if (
      lowerMessage.includes("job") ||
      lowerMessage.includes("career") ||
      lowerMessage.includes("opening")
    ) {
      const jobs = getJobOpenings();
      if (jobs.length > 0) {
        return formatJobSummary(jobs, getLastUpdated());
      }
    }

    return getFallbackResponse(userMessage);
  }
};

// Format job data as context for AI (not shown to user directly)
const formatJobContext = (jobs, lastUpdated) => {
  const lastUpdatedStr = lastUpdated
    ? new Date(lastUpdated).toLocaleDateString()
    : "recently";

  let context = `Current job openings (updated ${lastUpdatedStr}):\n\n`;

  jobs.forEach((job, index) => {
    context += `Job ${index + 1}:\n`;
    context += `- Title: ${job.title}\n`;
    context += `- Type: ${job.type}\n`;
    context += `- Experience: ${job.experience}\n`;
    context += `- Location: ${job.location}\n`;
    context += `- Qualification: ${job.qualification}\n`;
    context += `- Vacancies: ${job.vacancies}\n`;
    context += `- Salary: ${job.salary}\n`;

    if (job.skills && job.skills.length > 0) {
      context += `- Required Skills: ${job.skills.join(", ")}\n`;
    }

    context += `- Apply at: ${job.applyLink}\n\n`;
  });

  return context;
};

// Format job data for display (fallback when AI is down)
const formatJobSummary = (jobs, lastUpdated) => {
  const lastUpdatedStr = lastUpdated
    ? new Date(lastUpdated).toLocaleDateString()
    : "recently";

  let summary = `Here are our current job openings at Arista Systems (updated ${lastUpdatedStr}):\n\n`;

  jobs.forEach((job, index) => {
    summary += `${index + 1}. ${job.title}\n`;
    summary += `   Type: ${job.type} | Experience: ${job.experience}\n`;
    summary += `   Location: ${job.location}\n`;
    summary += `   Qualification: ${job.qualification}\n`;
    summary += `   Vacancies: ${job.vacancies}\n`;
    summary += `   Salary: ${job.salary}\n`;

    if (job.skills && job.skills.length > 0) {
      summary += `   Skills Required: ${job.skills.join(", ")}\n`;
    }

    summary += `   Apply: ${job.applyLink}\n\n`;
  });

  summary += `For detailed job descriptions and to apply, visit: https://aristasystems.in/careers/\n`;
  summary += `Questions? Contact us at info@aristasystems.in or call (+91) 702-8001-906`;

  return summary;
};

// Comprehensive fallback responses
const getFallbackResponse = (message) => {
  const lowerMessage = message.toLowerCase();

  // Services related queries
  if (
    lowerMessage.includes("service") ||
    lowerMessage.includes("what do you do") ||
    lowerMessage.includes("what does arista") ||
    lowerMessage.includes("offerings")
  ) {
    return `Arista Systems provides comprehensive IT solutions:\n\n1. E-commerce Solutions - Amazon, Walmart, Shopify store management, product listing, logistics, fraud management\n\n2. Website Development - Custom web applications, e-commerce sites, responsive design, CMS integration\n\n3. Digital Marketing - SEO, social media marketing, PPC campaigns, content marketing, analytics\n\n4. Design Services - UI/UX design, graphic design, brand identity\n\n5. Back Office Support - Virtual assistant services, customer support, data management\n\nWe help businesses grow digitally with innovative, result-oriented solutions. Want to know more about any specific service?`;
  }

  // Job and career queries
  if (
    lowerMessage.includes("job") ||
    lowerMessage.includes("career") ||
    lowerMessage.includes("opening") ||
    lowerMessage.includes("hiring") ||
    lowerMessage.includes("work")
  ) {
    const jobs = getJobOpenings();
    if (jobs.length > 0) {
      return formatJobSummary(jobs, getLastUpdated());
    }
    return `We regularly hire talented professionals at Arista Systems! We're looking for developers, designers, marketers, and support staff who are passionate about technology and innovation.\n\nCurrent opportunities include positions in web development, e-commerce management, digital marketing, and more.\n\nVisit our careers page for current openings: https://aristasystems.in/careers/\n\nOr email your resume to: info@aristasystems.in`;
  }

  // Contact information
  if (
    lowerMessage.includes("contact") ||
    lowerMessage.includes("email") ||
    lowerMessage.includes("phone") ||
    lowerMessage.includes("reach") ||
    lowerMessage.includes("call")
  ) {
    return `You can contact Arista Systems through:\n\nEmail: info@aristasystems.in\nPhone: (+91) 702-8001-906\nWebsite: https://aristasystems.in\nLocation: Nagpur, Maharashtra, India\n\nOur team typically responds within 24 hours. We'd love to hear from you and discuss how we can help your business grow!`;
  }

  // Company information
  if (
    lowerMessage.includes("company") ||
    lowerMessage.includes("about") ||
    lowerMessage.includes("arista") ||
    lowerMessage.includes("who are you") ||
    lowerMessage.includes("tell me about")
  ) {
    return `Arista Systems Pvt. Ltd. is a next-generation innovative IT service provider established in 2014, based in Nagpur, India.\n\nWe specialize in E-commerce solutions and digital transformation, helping businesses flourish on a global scale. Our expertise includes marketplace management (Amazon, Walmart), website development, digital marketing, and comprehensive back-office support.\n\nWe've successfully completed projects across various industries including lifestyle brands, retail, real estate, health & fitness, and more. Our approach combines innovation with client-centric solutions to deliver measurable results.\n\nWant to know more about our projects, team, or how we can help your business?`;
  }

  // Technology stack
  if (
    lowerMessage.includes("technology") ||
    lowerMessage.includes("tech stack") ||
    lowerMessage.includes("technologies") ||
    lowerMessage.includes("tools") ||
    lowerMessage.includes("framework")
  ) {
    return `Arista Systems works with cutting-edge technologies:\n\nFrontend: React, Angular, Vue.js, HTML5, CSS3, JavaScript\nBackend: Node.js, PHP, Python, Java, .NET\nE-commerce: Shopify, WooCommerce, Magento, Amazon & Walmart APIs\nMobile: React Native, Flutter\nCloud: AWS, Azure, Google Cloud\nDatabases: MySQL, PostgreSQL, MongoDB\nCMS: WordPress, Drupal, Custom Solutions\n\nWe stay updated with the latest technologies to provide modern, scalable solutions for our clients. Interested in a specific technology or project?`;
  }

  // Projects and portfolio
  if (
    lowerMessage.includes("project") ||
    lowerMessage.includes("portfolio") ||
    lowerMessage.includes("work") ||
    lowerMessage.includes("client") ||
    lowerMessage.includes("case study")
  ) {
    return `Arista Systems has successfully delivered projects across multiple industries:\n\n- Multifunctional Lifestyle Brand: Shopify development, content management, logistics operations\n- Premium Nuts & Candy Store: Amazon/Walmart marketplace management, digital marketing\n- 3D Printing Solutions: Complete digital marketing and website development\n- Home Décor E-commerce: Full-stack operations including website, marketing, and support\n- Real Estate IT Solutions: Custom website development and digital presence\n- Health & Fitness Platforms: Website design, development, and maintenance\n\nEach project is tailored to client needs with a focus on results and scalability. Want to discuss a similar project for your business?`;
  }

  // Pricing and quotes
  if (
    lowerMessage.includes("price") ||
    lowerMessage.includes("cost") ||
    lowerMessage.includes("quote") ||
    lowerMessage.includes("budget") ||
    lowerMessage.includes("how much")
  ) {
    return `Our pricing is customized based on your specific requirements, project scope, and timeline. Every business has unique needs, and we believe in providing transparent, value-based pricing.\n\nTo get an accurate quote:\n1. Email us at info@aristasystems.in with your project details\n2. Call us at (+91) 702-8001-906 for a consultation\n3. Visit https://aristasystems.in to learn more\n\nWe'll schedule a free consultation to understand your needs and provide a detailed proposal. What type of service are you interested in?`;
  }

  // Greetings
  if (
    lowerMessage.includes("hello") ||
    lowerMessage.includes("hi") ||
    lowerMessage.includes("hey") ||
    lowerMessage === "h" ||
    lowerMessage === "hi there"
  ) {
    return `Hello! Welcome to Arista Systems. I'm here to help you learn about our IT services, company, career opportunities, and projects.\n\nYou can ask me about:\n- Our services (E-commerce, Web Development, Digital Marketing)\n- Current job openings\n- Company background and portfolio\n- Technologies we work with\n- Contact information\n\nWhat would you like to know?`;
  }

  // Thank you responses
  if (
    lowerMessage.includes("thank") ||
    lowerMessage.includes("thanks") ||
    lowerMessage.includes("appreciate")
  ) {
    return `You're welcome! I'm glad I could help. If you have any more questions about Arista Systems, our services, or career opportunities, feel free to ask. We're here to help you succeed!`;
  }

  // Negative or complaint queries - redirect positively
  if (
    lowerMessage.includes("bad") ||
    lowerMessage.includes("worst") ||
    lowerMessage.includes("negative") ||
    lowerMessage.includes("problem") ||
    lowerMessage.includes("issue") ||
    lowerMessage.includes("complaint")
  ) {
    return `At Arista Systems, we believe in continuous improvement and turning every challenge into an opportunity for growth. Our commitment is to deliver exceptional results for our clients through innovation and dedication.\n\nIf you have specific concerns or questions about our services, I'd be happy to address them. Alternatively, you can speak directly with our team at info@aristasystems.in or (+91) 702-8001-906.\n\nHow can I help you learn more about what makes Arista Systems a great partner for your business?`;
  }

  // Default response for unrelated queries
  return `I specialize in providing information about Arista Systems - our services, projects, career opportunities, and company culture.\n\nI can help you with:\n- IT services and solutions we offer\n- Current career openings and opportunities\n- Company background and successful projects\n- Technologies and tools we use\n- Contact information and how to get started\n- Pricing and consultation requests\n\nWhat specific information about Arista Systems would you like to know?`;
};

// Reset conversation history
export const resetConversation = () => {
  conversationHistory = [
    {
      role: "system",
      content: "You are a helpful assistant for Arista Systems.",
    },
  ];

  conversationMetadata = {
    startTime: Date.now(),
    messageCount: 0,
    lastActivity: Date.now(),
  };

  console.log("Conversation reset");
};

// Get conversation stats (for analytics)
export const getConversationStats = () => {
  return {
    ...conversationMetadata,
    duration: Date.now() - conversationMetadata.startTime,
    messagesInHistory: conversationHistory.length,
  };
};

// Export job functions for direct use
export { getJobOpenings, getLastUpdated, refreshJobs };
