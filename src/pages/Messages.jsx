import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Send, ShieldCheck } from 'lucide-react';

export default function Messages() {
  const { currentUser, role, navigate, showToast, refreshTrigger, draftThread, setDraftThread } = useApp();
  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadThreads();
    } else {
      setLoading(false);
    }
  }, [refreshTrigger, currentUser]);

  useEffect(() => {
    if (draftThread?.threadId) {
      setActiveThreadId(draftThread.threadId);
    }
  }, [draftThread]);

  useEffect(() => {
    if (currentUser && activeThreadId) {
      loadMessages(activeThreadId);
    }
  }, [activeThreadId, refreshTrigger, currentUser]);

  const loadThreads = async () => {
    setLoading(true);
    try {
      const data = await api.getThreads();
      setThreads(data || []);
      if (draftThread?.threadId) {
        setActiveThreadId(draftThread.threadId);
      } else if (data && data.length > 0 && !activeThreadId) {
        setActiveThreadId(data[0].threadId);
      }
    } catch (err) {
      showToast('Error loading threads: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (threadId) => {
    try {
      const msgs = await api.getMessages(threadId);
      setMessages(msgs || []);
    } catch (err) {
      console.error(err);
    }
  };

  if (!currentUser) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>Sign In to Access Messages</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px', marginBottom: '20px' }}>
          B2B communications are encrypted and restricted to authenticated Buyers and Suppliers.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('login')}>
          Sign In
        </button>
      </div>
    );
  }

  // Include draft thread in sidebar if not yet persisted
  const combinedThreads = [...threads];
  if (draftThread?.threadId && !combinedThreads.some((t) => t.threadId === draftThread.threadId)) {
    combinedThreads.unshift({
      threadId: draftThread.threadId,
      threadTitle: draftThread.threadTitle,
      lastMessage: 'New inquiry thread — write a message below',
      lastTimestamp: new Date().toISOString(),
      participants: [currentUser.company || currentUser.name, draftThread.recipient],
      rfqRef: draftThread.rfqRef,
      materialRef: draftThread.materialRef,
    });
  }

  const activeThread = combinedThreads.find((t) => t.threadId === activeThreadId) || combinedThreads[0];
  const myCompanyOrName = (currentUser.company || currentUser.name || '').toLowerCase();

  const resolveRecipient = () => {
    if (draftThread && draftThread.threadId === activeThread?.threadId && draftThread.recipient) {
      return draftThread.recipient;
    }
    const other = (activeThread?.participants || []).find(
      (p) => p.toLowerCase() !== myCompanyOrName && p.toLowerCase() !== (currentUser.name || '').toLowerCase()
    );
    return other || (role === 'seller' ? 'Apex Manufacturing Corp' : 'Atlas Polymers');
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeThread) return;

    setSending(true);
    try {
      const savedMsg = await api.sendMessage({
        threadId: activeThread.threadId,
        threadTitle: activeThread.threadTitle,
        recipient: resolveRecipient(),
        rfqRef: activeThread.rfqRef || draftThread?.rfqRef || null,
        materialRef: activeThread.materialRef || draftThread?.materialRef || null,
        text: inputText.trim(),
      });
      setMessages((prev) => [...prev, savedMsg]);
      setInputText('');
      if (draftThread?.threadId === activeThread.threadId) {
        setDraftThread(null);
      }
      await loadThreads();
    } catch (err) {
      showToast('Failed to send message: ' + err.message, 'danger');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <div className="breadcrumb">B2B Workspace / Audit-Logged Communications</div>
          <h1 className="page-title">Enterprise B2B Communications</h1>
          <p className="page-subtitle">
            Conversations scoped strictly to <b>{currentUser.company || currentUser.name}</b> and linked to RFQs, listings, and orders.
          </p>
        </div>
      </div>

      <div className="messages-container">
        <div className="threads-sidebar">
          <div className="threads-header">
            <span>Conversations ({combinedThreads.length})</span>
          </div>

          <div className="threads-list">
            {loading ? (
              <div style={{ padding: '20px', fontSize: '13px', color: 'var(--text-muted)' }}>Loading threads...</div>
            ) : combinedThreads.length === 0 ? (
              <div style={{ padding: '20px', fontSize: '13px', color: 'var(--text-muted)' }}>
                No conversations yet. Click "Message Supplier" on any material or RFQ to start one.
              </div>
            ) : (
              combinedThreads.map((t) => {
                const isActive = t.threadId === activeThread?.threadId;
                return (
                  <div
                    key={t.threadId}
                    className={`thread-item ${isActive ? 'active' : ''}`}
                    onClick={() => setActiveThreadId(t.threadId)}
                  >
                    <div className="thread-title">{t.threadTitle}</div>
                    <div className="thread-snippet">{t.lastMessage}</div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {new Date(t.lastTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="chat-pane">
          <div className="chat-header">
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 800 }}>
                {activeThread?.threadTitle || 'Select a Conversation'}
              </h3>
              {activeThread && (
                <span className="badge badge-blue" style={{ marginTop: '4px' }}>
                  Ref: {activeThread.threadId.replace('TH-', '')}
                </span>
              )}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={14} /> Audit Logged & Verified
            </div>
          </div>

          <div className="chat-messages-area">
            {messages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                No messages in this thread yet. Send a message below to start the conversation.
              </div>
            ) : (
              messages.map((m) => {
                const isMe =
                  m.senderId === currentUser.id ||
                  (m.sender || '').toLowerCase() === (currentUser.name || '').toLowerCase() ||
                  (m.sender || '').toLowerCase() === myCompanyOrName;
                const isSystem = m.senderRole === 'system';

                if (isSystem) {
                  return (
                    <div key={m.id} className="chat-bubble chat-bubble-system">
                      {m.text}
                    </div>
                  );
                }

                return (
                  <div key={m.id} className={`chat-bubble ${isMe ? 'chat-bubble-me' : 'chat-bubble-them'}`}>
                    <div style={{ fontSize: '11px', fontWeight: 700, marginBottom: '2px', opacity: 0.85 }}>
                      {isMe ? `${currentUser.name} (You)` : m.sender}
                    </div>
                    <div>{m.text}</div>
                    <div style={{ fontSize: '10px', textAlign: 'right', marginTop: '4px', opacity: 0.7 }}>
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form className="chat-input-area" onSubmit={handleSendMessage}>
            <input
              type="text"
              className="form-control"
              placeholder={
                activeThread
                  ? `Message ${resolveRecipient()} as ${currentUser.name}...`
                  : 'Select or start a thread first'
              }
              value={inputText}
              disabled={!activeThread}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={sending || !activeThread}>
              <Send size={15} /> Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
