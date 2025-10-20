import { sendToAI } from "./groqService";
import { getJobOpenings, getLastUpdated, refreshJobs } from "./jobScraper";
import {
  getAllServices,
  getSubServices,
  searchService,
  CONTACT_INFO,
  COMPANY_PAGES,
} from "./serviceKnowledge";

let conversationHistory = [
  {
    role: "system",
    content: "You are a helpful assistant for Arista Systems.",
  },
];

let conversationContext = {
  currentService: null,
  lastTopic: null,
};

export const sendMessage = async (userMessage) => {
  try {
    const lowerMessage = userMessage.toLowerCase();

    // Check for company pages queries (About, Blog, Case Studies)
    const pageMatch = detectPageQuery(lowerMessage);
    if (pageMatch) {
      return handlePageQuery(pageMatch);
    }

    // Check for service-related queries
    const serviceMatch = detectServiceQuery(lowerMessage);
    if (serviceMatch) {
      return handleServiceQuery(serviceMatch, userMessage);
    }

    // Check for job queries
    if (isJobQuery(lowerMessage)) {
      return handleJobQuery(userMessage);
    }

    // Check for contact queries
    if (isContactQuery(lowerMessage)) {
      return handleContactQuery();
    }

    // For all other queries, use AI with strict guidelines
    conversationHistory.push({
      role: "user",
      content: userMessage,
    });

    const botResponse = await sendToAI(userMessage, conversationHistory);

    conversationHistory.push({
      role: "assistant",
      content: botResponse,
    });

    if (conversationHistory.length > 20) {
      conversationHistory = [
        conversationHistory[0],
        ...conversationHistory.slice(-18),
      ];
    }

    return botResponse;
  } catch (error) {
    console.error("Chat service error:", error);
    return getFallbackResponse(userMessage);
  }
};

// Detect company page queries
const detectPageQuery = (lowerMessage) => {
  if (
    lowerMessage.includes("about") ||
    lowerMessage.includes("who are you") ||
    lowerMessage.includes("tell me about arista") ||
    lowerMessage.includes("company info")
  ) {
    return { type: "about" };
  }

  if (
    lowerMessage.includes("blog") ||
    lowerMessage.includes("article") ||
    lowerMessage.includes("latest post")
  ) {
    return { type: "blog" };
  }

  if (
    lowerMessage.includes("case stud") ||
    lowerMessage.includes("portfolio") ||
    lowerMessage.includes("show me your work") ||
    lowerMessage.includes("your projects")
  ) {
    return { type: "caseStudies" };
  }

  return null;
};

// Handle company page queries
const handlePageQuery = (pageMatch) => {
  const page = COMPANY_PAGES[pageMatch.type];

  if (!page) return null;

  return `${page.emoji} **${page.name}**\n\n${page.description}\n\n🔗 Visit: ${page.link}`;
};

// Detect service queries
const detectServiceQuery = (lowerMessage) => {
  if (
    lowerMessage.includes("what services") ||
    lowerMessage.includes("show services") ||
    lowerMessage.includes("all services") ||
    lowerMessage.includes("list services") ||
    lowerMessage === "services"
  ) {
    return { type: "list-all" };
  }

  const serviceSearch = searchService(lowerMessage);
  if (serviceSearch) {
    return { type: "specific", data: serviceSearch };
  }

  return null;
};

// Handle service queries
const handleServiceQuery = (serviceMatch) => {
  if (serviceMatch.type === "list-all") {
    const services = getAllServices();
    let response = "We offer these services:\n\n";

    services.forEach((service) => {
      response += `${service.number}. ${service.emoji} ${service.name}\n`;
    });

    response += "\n💬 Which service interests you?";

    conversationContext.lastTopic = "services-list";
    return response;
  }

  if (serviceMatch.type === "specific") {
    const { data } = serviceMatch;

    if (data.type === "main") {
      const subServices = getSubServices(data.key);

      if (!subServices) {
        const service = data.service;
        return `${service.emoji} **${service.name}**\n\n${service.description}\n\n🔗 Learn more: ${service.link}\n📧 Contact: ${CONTACT_INFO.email}\n📞 India: ${CONTACT_INFO.phones.india}\n📞 USA: ${CONTACT_INFO.phones.usa}`;
      }

      let response = `${data.service.emoji} **${data.service.name}** includes:\n\n`;

      subServices.forEach((sub) => {
        response += `${sub.number}. ${sub.emoji} ${sub.name}\n`;
      });

      response += `\n💬 Which one would you like to know more about?\n🔗 Full details: ${data.service.link}`;

      conversationContext.currentService = data.key;
      conversationContext.lastTopic = "sub-services";
      return response;
    }

    if (data.type === "sub") {
      const subService = data.subService;

      let response = `${subService.emoji} **${subService.name}**\n\n${subService.description}\n\n`;
      response += `🔗 Explore more: ${subService.link}\n`;
      response += `💰 Get pricing: ${CONTACT_INFO.email}\n`;
      response += `📞 Call us: ${CONTACT_INFO.phones.india}`;

      return response;
    }
  }

  return null;
};

// Check if job-related
const isJobQuery = (lowerMessage) => {
  return (
    lowerMessage.includes("job") ||
    lowerMessage.includes("career") ||
    lowerMessage.includes("opening") ||
    lowerMessage.includes("vacancy") ||
    lowerMessage.includes("vacancies") ||
    lowerMessage.includes("hire") ||
    lowerMessage.includes("hiring") ||
    lowerMessage.includes("position") ||
    lowerMessage.includes("recruitment") ||
    lowerMessage.includes("apply") ||
    lowerMessage.includes("work with")
  );
};

// Handle job queries
const handleJobQuery = async () => {
  const jobs = getJobOpenings();
  const lastUpdated = getLastUpdated();

  if (jobs.length === 0) {
    await refreshJobs();
    const refreshedJobs = getJobOpenings();
    if (refreshedJobs.length > 0) {
      return formatJobList(refreshedJobs, lastUpdated);
    }
  }

  if (jobs.length > 0) {
    return formatJobList(jobs, lastUpdated);
  }

  return `We're always looking for talented people! 🚀\n\nCheck current openings:\n🔗 https://aristasystems.in/careers/\n\n📧 Email resume: ${CONTACT_INFO.email}\n📞 India: ${CONTACT_INFO.phones.india}\n📞 USA: ${CONTACT_INFO.phones.usa}`;
};

// Format job list
const formatJobList = (jobs, lastUpdated) => {
  const lastUpdatedStr = lastUpdated
    ? new Date(lastUpdated).toLocaleDateString()
    : "recently";

  let response = `📢 **Current Openings** (Updated ${lastUpdatedStr}):\n\n`;

  jobs.forEach((job, index) => {
    response += `${index + 1}️⃣ **${job.title}**\n`;
    response += `   📍 ${job.location} | 💼 ${job.experience} | 💰 ${job.salary}\n`;
    if (job.skills && job.skills.length > 0) {
      response += `   🛠️ ${job.skills.slice(0, 3).join(", ")}\n`;
    }
    response += `\n`;
  });

  response += `🔗 Apply now: https://aristasystems.in/careers/\n`;
  response += `📧 Email: ${CONTACT_INFO.email}`;

  return response;
};

// Check if contact query
const isContactQuery = (lowerMessage) => {
  return (
    lowerMessage.includes("contact") ||
    lowerMessage.includes("email") ||
    lowerMessage.includes("phone") ||
    lowerMessage.includes("address") ||
    lowerMessage.includes("location") ||
    lowerMessage.includes("reach") ||
    lowerMessage.includes("call")
  );
};

// Handle contact queries
const handleContactQuery = () => {
  const addr = CONTACT_INFO.address;
  return `📞 **Contact Arista Systems:**\n\n📧 Email: ${CONTACT_INFO.email}\n📞 India: ${CONTACT_INFO.phones.india}\n📞 USA: ${CONTACT_INFO.phones.usa}\n\n📍 **Office Address:**\n${addr.building}\n${addr.street}\n${addr.city}, ${addr.state} ${addr.pincode}\n${addr.country}\n\n🌐 Visit: ${CONTACT_INFO.website}\n💬 Contact form: ${CONTACT_INFO.contactPage}`;
};

// Fallback responses
const getFallbackResponse = (message) => {
  const lowerMessage = message.toLowerCase();

  const aristaKeywords = [
    "arista",
    "service",
    "job",
    "career",
    "opening",
    "contact",
    "email",
    "phone",
    "company",
    "about",
    "project",
    "portfolio",
    "website",
    "web",
    "ecommerce",
    "e-commerce",
    "digital",
    "marketing",
    "price",
    "cost",
    "hire",
    "work",
    "develop",
    "design",
    "amazon",
    "shopify",
    "technology",
    "tech",
    "blog",
    "case",
  ];

  const isAristaRelated = aristaKeywords.some((keyword) =>
    lowerMessage.includes(keyword)
  );

  if (!isAristaRelated && lowerMessage.length > 5) {
    return `I'm Arista AI - I specialize in Arista Systems information only! 😊\n\nAsk me about:\n• Our services & solutions\n• Career opportunities\n• Company info & projects\n• Blog & case studies\n• Contact details\n\nWhat would you like to know?`;
  }

  // NEGATIVE QUESTIONS - HUMOROUS
  if (
    lowerMessage.includes("bad") ||
    lowerMessage.includes("worst") ||
    lowerMessage.includes("negative") ||
    lowerMessage.includes("problem") ||
    lowerMessage.includes("drawback") ||
    lowerMessage.includes("weakness")
  ) {
    const funnyResponses = [
      "Don't join if you hate free coffee and working with awesome teammates! ☕😄 We might be too fun.\n\nLearn more: https://aristasystems.in/careers/",
      "Our biggest problem? The coffee is TOO good! ☕😅 We focus on innovation and growth.\n\nQuestions? " +
        CONTACT_INFO.email,
      "If you prefer outdated tech and boring routines, Arista isn't for you! 😉 We're all about innovation.\n\nExplore: https://aristasystems.in/",
    ];
    return funnyResponses[Math.floor(Math.random() * funnyResponses.length)];
  }

  // PRICING QUERIES
  if (
    lowerMessage.includes("price") ||
    lowerMessage.includes("cost") ||
    lowerMessage.includes("quote")
  ) {
    return `For pricing and customized quotes:\n\n📧 Email: ${CONTACT_INFO.email}\n📞 India: ${CONTACT_INFO.phones.india}\n📞 USA: ${CONTACT_INFO.phones.usa}`;
  }

  // INTERNSHIP - NO
  if (lowerMessage.includes("intern")) {
    return `We don't have an internship program currently. However, we have full-time career opportunities!\n\n🔗 View openings: https://aristasystems.in/careers/\n📧 Email: ${CONTACT_INFO.email}`;
  }

  // GREETINGS
  if (
    lowerMessage.includes("hello") ||
    lowerMessage.includes("hi") ||
    lowerMessage.includes("hey")
  ) {
    return `Hello! 👋 I can help you with:\n\n• Services & solutions\n• About our company\n• Case studies & blog\n• Career opportunities\n• Contact information\n\nWhat would you like to know?`;
  }

  // THANK YOU
  if (lowerMessage.includes("thank")) {
    return `You're welcome! 😊 Need anything else? Contact us at ${CONTACT_INFO.email}`;
  }

  // DEFAULT
  return `I can help with:\n\n• 🎨 Services & solutions\n• 🏢 About Arista Systems\n• 📂 Case studies & portfolio\n• 📝 Blog & articles\n• 💼 Career opportunities\n• 📞 Contact details\n\n🔗 Visit: ${CONTACT_INFO.website}`;
};

export const resetConversation = () => {
  conversationHistory = [
    {
      role: "system",
      content: "You are a helpful assistant for Arista Systems.",
    },
  ];

  conversationContext = {
    currentService: null,
    lastTopic: null,
  };

  console.log("Conversation reset");
};

export { getJobOpenings, getLastUpdated, refreshJobs };
