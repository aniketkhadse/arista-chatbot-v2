import { useState, useRef, useEffect } from "react";
import {
  Send,
  User,
  Bot,
  Loader2,
  X,
  RotateCcw,
  Copy,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  MoveLeft,
} from "lucide-react";
import { sendMessage, resetConversation } from "../utils/chatService";

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [lastMessageTime, setLastMessageTime] = useState(0);
  const [copiedId, setCopiedId] = useState(null);
  const [hasShownWelcome, setHasShownWelcome] = useState(false);
  const messagesContainerRef = useRef(null);
  const textareaRef = useRef(null);
  const latestMessageRef = useRef(null);

  // IMPROVED: Scroll to show START of new message at TOP
  const scrollToLatestMessage = () => {
    setTimeout(() => {
      if (latestMessageRef.current) {
        latestMessageRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start", // Show START of message at TOP
          inline: "nearest",
        });
      }
    }, 100);
  };

  useEffect(() => {
    scrollToLatestMessage();
  }, [messages, isTyping]);

  // Load conversation from sessionStorage
  useEffect(() => {
    if (isOpen) {
      const savedMessages = sessionStorage.getItem("aristaChatMessages");
      const savedWelcome = sessionStorage.getItem("aristaWelcomeShown");

      if (savedMessages) {
        try {
          const parsed = JSON.parse(savedMessages);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
            setHasShownWelcome(true);
            setShowSuggestions(false);
            return;
          }
        } catch (e) {
          console.error("Failed to load chat history");
        }
      }

      if (!savedWelcome || savedWelcome === "false") {
        showWelcomeMessage();
      }
    }
  }, [isOpen]);

  // Save messages to sessionStorage
  useEffect(() => {
    if (messages.length > 0) {
      sessionStorage.setItem("aristaChatMessages", JSON.stringify(messages));
    }
  }, [messages]);

  // Random welcome messages
  const showWelcomeMessage = async () => {
    setIsTyping(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const welcomeMessages = [
      "Hello! I'm Arista AI. How can I help you today? 😊",
      "Hi there! I'm here to answer questions about Arista Systems! 👋",
      "Welcome! Ask me anything about our services, jobs, or company! 🚀",
      "Hey! I'm your Arista assistant. What would you like to know? 💡",
    ];

    const welcomeMessage = {
      id: crypto.randomUUID(),
      text: welcomeMessages[Math.floor(Math.random() * welcomeMessages.length)],
      sender: "bot",
      timestamp: new Date().toISOString(),
    };

    setMessages([welcomeMessage]);
    setIsTyping(false);
    setHasShownWelcome(true);
    sessionStorage.setItem("aristaWelcomeShown", "true");
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [inputMessage]);

  // Message validation and sending
  const handleSend = async () => {
    const trimmedMessage = inputMessage.trim();

    if (!trimmedMessage || isLoading) return;

    // Character limit validation
    if (trimmedMessage.length > 500) {
      const errorMessage = {
        id: crypto.randomUUID(),
        text: "⚠️ Message too long! Please keep it under 500 characters.",
        sender: "bot",
        timestamp: new Date().toISOString(),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMessage]);
      return;
    }

    // Silent rate limiting
    const now = Date.now();
    if (now - lastMessageTime < 1000) {
      return;
    }
    setLastMessageTime(now);

    const userMessage = {
      id: crypto.randomUUID(),
      text: trimmedMessage,
      sender: "user",
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setShowSuggestions(false);
    setIsLoading(true);
    setIsTyping(true);

    try {
      const botResponse = await sendMessageWithRetry(trimmedMessage);

      // Dynamic typing delay based on response length
      const typingDelay = Math.min(botResponse.length * 15, 2000);
      await new Promise((resolve) => setTimeout(resolve, typingDelay));

      setIsTyping(false);

      const botMessage = {
        id: crypto.randomUUID(),
        text: botResponse,
        sender: "bot",
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      setIsTyping(false);

      const errorMessage = {
        id: crypto.randomUUID(),
        text: "⚠️ I'm experiencing technical difficulties. Please contact us at hr@aristasystems.in or call (+91) 702-8001-906",
        sender: "bot",
        timestamp: new Date().toISOString(),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessageWithRetry = async (message, retries = 3) => {
    for (let i = 0; i < retries; i++) {
      try {
        return await sendMessage(message);
      } catch (error) {
        if (i === retries - 1) throw error;
        await new Promise((resolve) =>
          setTimeout(resolve, Math.pow(2, i) * 1000)
        );
      }
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  // Reset conversation
  const handleReset = () => {
    const confirmReset = window.confirm(
      "Are you sure you want to clear the conversation? This cannot be undone."
    );
    if (confirmReset) {
      setMessages([]);
      setHasShownWelcome(false);
      setShowSuggestions(true);
      sessionStorage.removeItem("aristaChatMessages");
      sessionStorage.removeItem("aristaWelcomeShown");
      resetConversation();
      showWelcomeMessage();
    }
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Better feedback with temporary message
  const handleFeedback = (messageId, isPositive) => {
    console.log(
      `Feedback for message ${messageId}: ${
        isPositive ? "Positive" : "Negative"
      }`
    );

    const feedbackMsg = {
      id: crypto.randomUUID(),
      text: `Thanks for your feedback! ${isPositive ? "😊" : "We'll improve!"}`,
      sender: "bot",
      timestamp: new Date().toISOString(),
      isError: false,
    };

    setMessages((prev) => [...prev, feedbackMsg]);

    setTimeout(() => {
      setMessages((prev) => prev.filter((m) => m.id !== feedbackMsg.id));
    }, 3000);
  };

  const suggestedQuestions = [
    "What services do you offer?",
    "Tell me about Arista Systems",
    "Show me your case studies",
    "Current job openings?",
    "Latest blog posts?",
    "How to contact you?",
  ];

  const handleSuggestionClick = (question) => {
    setInputMessage(question);
    textareaRef.current?.focus();
  };

  const linkifyText = (text) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.split(urlRegex).map((part, index) => {
      if (part.match(urlRegex)) {
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 underline hover:text-blue-300 transition-colors"
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };

  return (
    <>
      {/* Floating Chat Button with PULSE ANIMATION */}
      {!isOpen && (
        <button
          onClick={toggleChat}
          className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-br from-black
          -600 to-blue-800 hover:from-blue-700 hover:to-blue-900 text-white rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 z-50 overflow-hidden group animate-pulse-soft"
          style={{
            boxShadow: "0 8px 32px rgba(37, 99, 235, 0.4)",
            animation: "pulse-glow 2s ease-in-out infinite",
          }}
          aria-label="Open chat"
        >
          <style>{`
            @keyframes pulse-glow {
              0%, 100% {
                box-shadow: 0 8px 32px rgba(37, 99, 235, 0.4);
                transform: scale(1);
              }
              50% {
                box-shadow: 0 8px 48px rgba(37, 99, 235, 0.6);
                transform: scale(1.05);
              }
            }
          `}</style>

          <img
            src="/logo.png"
            alt="Arista AI"
            className="w-10 h-10 object-contain"
            onError={(e) => {
              e.target.style.display = "none";
              e.target.nextElementSibling.style.display = "block";
            }}
          />
          <Bot size={28} style={{ display: "none" }} />

          {/* Notification badge */}
          {messages.length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center animate-pulse">
              {messages.length}
            </span>
          )}
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className="fixed bottom-6 right-6 w-96 h-[600px] rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden"
          style={{
            backgroundColor: "rgba(14, 14, 14)",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.5)",
          }}
        >
          {/* Background Logo */}
          <div
            className="absolute inset-0 pointer-events-none flex items-center justify-center"
            style={{ zIndex: 1 }}
          >
            <img
              src="/logo.png"
              alt="Arista Background"
              className="object-contain opacity-10"
              style={{
                width: "60%",
                height: "auto",
              }}
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          </div>

          {/* Chat Header - CLEANED */}
          <div className="bg-[rgba(14,14,14)] text-white p-4 rounded-t-2xl relative z-10 border-b border-gray-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center overflow-hidden">
                  <img
                    src="/logo.png"
                    alt="Arista"
                    className="w-8 h-8 object-contain mx-auto"
                    onError={(e) => {
                      e.target.style.display = "none";
                      e.target.nextElementSibling.style.display = "flex";
                    }}
                  />
                  <Bot
                    size={22}
                    className="text-white"
                    style={{ display: "none" }}
                  />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Arista Assistant</h3>
                  <p className="text-blue-200 text-xs flex items-center">
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-1.5 animate-pulse"></span>
                    Online • Ready to help
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {/* ONLY Reset and Close buttons */}
                <button
                  onClick={handleReset}
                  className="w-8 h-8 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
                  title="Reset conversation"
                  aria-label="Reset conversation"
                >
                  <RotateCcw size={16} className="text-white" />
                </button>
                <button
                  onClick={toggleChat}
                  className="w-8 h-8 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
                  aria-label="Close chat"
                >
                  <X size={18} className="text-white" />
                </button>
              </div>
            </div>
          </div>

          {/* Messages Container */}
          <div
            ref={messagesContainerRef}
            className="flex-1 overflow-y-auto p-4 relative z-10 scroll-smooth"
            style={{ backgroundColor: "transparent" }}
          >
            {messages.map((message, index) => {
              const isLatest = index === messages.length - 1;
              return (
                <div
                  key={message.id}
                  ref={isLatest ? latestMessageRef : null}
                  className={`flex mb-4 ${
                    message.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`flex max-w-xs ${
                      message.sender === "user"
                        ? "flex-row-reverse"
                        : "flex-row"
                    } items-start space-x-2`}
                  >
                    <div
                      className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                        message.sender === "user"
                          ? "bg-gradient-to-br from-blue-500 to-blue-600"
                          : message.isError
                          ? "bg-red-500"
                          : "bg-gray-700"
                      }`}
                    >
                      {message.sender === "user" ? (
                        <User size={16} className="text-white" />
                      ) : (
                        <Bot size={16} className="text-white" />
                      )}
                    </div>
                    <div className="flex flex-col">
                      <div
                        className={`px-4 py-2.5 rounded-2xl ${
                          message.sender === "user"
                            ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-br-none"
                            : message.isError
                            ? "bg-red-900/30 text-red-200 rounded-bl-none border border-red-500/30"
                            : "bg-gray-800 text-gray-100 rounded-bl-none"
                        }`}
                        style={
                          message.sender !== "user" && !message.isError
                            ? {
                                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
                              }
                            : {}
                        }
                      >
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">
                          {linkifyText(message.text)}
                        </p>
                        <span
                          className={`text-xs mt-1.5 block ${
                            message.sender === "user"
                              ? "text-blue-200"
                              : message.isError
                              ? "text-red-400"
                              : "text-gray-400"
                          }`}
                        >
                          {new Date(message.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {/* Message actions - ONLY Copy and Feedback (NO Regenerate) */}
                      {message.sender === "bot" && !message.isError && (
                        <div className="flex items-center space-x-1 mt-1.5 ml-1">
                          <button
                            onClick={() => handleCopy(message.text, message.id)}
                            className="p-1 hover:bg-gray-700 rounded transition-colors"
                            title="Copy message"
                            aria-label="Copy message"
                          >
                            {copiedId === message.id ? (
                              <span className="text-xs text-blue-400">
                                ✓ Copied
                              </span>
                            ) : (
                              <Copy size={12} className="text-gray-400" />
                            )}
                          </button>
                          <button
                            onClick={() => handleFeedback(message.id, true)}
                            className="p-1 hover:bg-gray-700 rounded transition-colors"
                            title="Helpful"
                            aria-label="Mark as helpful"
                          >
                            <ThumbsUp
                              size={12}
                              className="text-gray-400 hover:text-green-400"
                            />
                          </button>
                          <button
                            onClick={() => handleFeedback(message.id, false)}
                            className="p-1 hover:bg-gray-700 rounded transition-colors"
                            title="Not helpful"
                            aria-label="Mark as not helpful"
                          >
                            <ThumbsDown
                              size={12}
                              className="text-gray-400 hover:text-red-400"
                            />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Typing Animation */}
            {isTyping && (
              <div className="flex justify-start mb-4" ref={latestMessageRef}>
                <div className="flex items-start space-x-2">
                  <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot size={16} className="text-white" />
                  </div>
                  <div className="bg-gray-800 text-gray-100 px-4 py-3 rounded-2xl rounded-bl-none">
                    <div className="flex items-center space-x-1">
                      <div className="flex space-x-1">
                        <div
                          className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
                          style={{ animationDelay: "0ms" }}
                        ></div>
                        <div
                          className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
                          style={{ animationDelay: "150ms" }}
                        ></div>
                        <div
                          className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
                          style={{ animationDelay: "300ms" }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Suggested Questions */}
          {showSuggestions && messages.length <= 1 && (
            <div
              className="px-4 py-3 border-t border-gray-800 relative z-10"
              style={{ backgroundColor: "rgba(14, 14, 14)" }}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-400">Try asking:</p>
                <button
                  onClick={() => setShowSuggestions(false)}
                  className="text-xs text-gray-500 hover:text-gray-300"
                  aria-label="Hide suggestions"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((question, index) => (
                  <button
                    key={index}
                    onClick={() => handleSuggestionClick(question)}
                    className="text-xs bg-blue-900/40 text-blue-300 px-3 py-1.5 rounded-full hover:bg-blue-800/50 transition-colors border border-blue-700/50"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Show suggestions button when hidden */}
          {!showSuggestions && messages.length > 1 && (
            <div
              className="px-4 py-2 border-t border-gray-800 relative z-10"
              style={{ backgroundColor: "rgba(14, 14, 14)" }}
            >
              <button
                onClick={() => setShowSuggestions(true)}
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center space-x-1"
              >
                <RefreshCw size={12} />
                <span>Show suggested questions</span>
              </button>
            </div>
          )}

          {/* Input Area */}
          <div
            className="p-4 border-t border-gray-800 rounded-b-2xl relative z-10"
            style={{ backgroundColor: "rgba(14, 14, 14)" }}
          >
            <div className="flex space-x-2 items-end">
              <textarea
                ref={textareaRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                className="flex-1 bg-gray-800 border border-gray-600 text-white placeholder-gray-400 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm max-h-32"
                rows="1"
                aria-label="Message input"
                disabled={isLoading}
                maxLength={500}
              />
              <button
                onClick={handleSend}
                disabled={!inputMessage.trim() || isLoading}
                className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-3 rounded-xl hover:from-blue-700 hover:to-blue-800 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed transition-all flex items-center justify-center min-w-[44px]"
                aria-label="Send message"
              >
                {isLoading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>
            {/* Character counter */}
            <div className="text-xs text-gray-500 mt-1 text-right">
              {inputMessage.length}/500
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;
