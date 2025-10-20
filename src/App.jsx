import ChatBot from "./components/ChatBot";

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Simple Demo Content */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold text-gray-800 mb-6">
            Arista Systems Chatbot Demo
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Click the chat button in the bottom right to test the chatbot!
          </p>
          
          <div className="bg-white rounded-lg p-8 shadow-md">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Try These Questions:
            </h2>
            <div className="text-left space-y-2 text-gray-600">
              <p>• "What services do you offer?"</p>
              <p>• "Tell me about Digital Marketing"</p>
              <p>• "Any job openings?"</p>
              <p>• "How to contact you?"</p>
              <p>• "What is SEO?"</p>
            </div>
          </div>
        </div>
      </div>

      {/* Floating ChatBot */}
      <ChatBot />
    </div>
  );
}

export default App;