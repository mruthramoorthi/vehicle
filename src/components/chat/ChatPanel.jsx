import React, { useState, useEffect, useRef } from 'react';
import { chatService } from '../../services/api';

const ChatPanel = ({ user, role }) => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.vehicle_id, selectedConversation.other_user_id);
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const result = await chatService.getConversations();
      if (result.success) {
        setConversations(result.data);
        if (result.data.length > 0) {
          setSelectedConversation(result.data[0]);
        }
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (vehicleId, otherUserId) => {
    try {
      const result = await chatService.getThread(vehicleId, otherUserId);
      if (result.success) {
        setMessages(result.data);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      const result = await chatService.send({
        vehicle_id: selectedConversation.vehicle_id,
        to_user_id: selectedConversation.other_user_id,
        message: newMessage
      });
      if (result.success) {
        setNewMessage('');
        loadMessages(
          selectedConversation.vehicle_id,
          selectedConversation.other_user_id
        );
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading chats...</div>;
  }

  if (conversations.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No conversations yet. Start by responding to an offer or interest.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow flex flex-col sm:flex-row h-[32rem] sm:h-96">
      <div className="w-full sm:w-1/3 border-b sm:border-b-0 sm:border-r overflow-y-auto max-h-40 sm:max-h-none shrink-0">
        {conversations.map((conv) => (
          <div
            key={`${conv.vehicle_id}-${conv.other_user_id}`}
            onClick={() => setSelectedConversation(conv)}
            className={`p-3 cursor-pointer hover:bg-gray-50 ${
              selectedConversation?.vehicle_id === conv.vehicle_id &&
              selectedConversation?.other_user_id === conv.other_user_id
                ? 'bg-blue-50'
                : ''
            }`}
          >
            <div className="flex items-center">
              {conv.vehicle_thumbnail && (
                <img
                  src={`/uploads/${conv.vehicle_thumbnail}`}
                  alt="Vehicle"
                  className="w-10 h-10 rounded object-cover mr-3"
                />
              )}
              <div>
                <p className="font-medium text-sm">
                  {conv.other_user_name}
                </p>
                <p className="text-xs text-gray-500">
                  {conv.make} {conv.model}
                </p>
                <p className="text-xs text-gray-400 truncate">
                  {conv.message}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="w-full sm:w-2/3 flex flex-col flex-1 min-h-0">
        {selectedConversation && (
          <>
            <div className="p-3 border-b">
              <p className="font-medium">
                Chat with {selectedConversation.other_user_name}
              </p>
              <p className="text-xs text-gray-500">
                {selectedConversation.make} {selectedConversation.model}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {messages.length === 0 ? (
                <p className="text-center text-gray-500">No messages yet</p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender_role === role ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs px-4 py-2 rounded-lg ${
                        msg.sender_role === role
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-800'
                      }`}
                    >
                      <p className="text-sm">{msg.message}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {new Date(msg.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t flex">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-l focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-r hover:bg-blue-700"
              >
                Send
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default ChatPanel;