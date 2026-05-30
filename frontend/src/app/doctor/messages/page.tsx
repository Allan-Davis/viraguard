'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { messageAPI, patientAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import AppShell from '@/components/AppShell';
import { format } from 'date-fns';

export default function DoctorMessagesPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [activeConv, setActiveConv] = useState<any>(null);
  const [msgText, setMsgText] = useState('');

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => messageAPI.getConversations().then(r => r.data),
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', activeConv?.partner?.id],
    queryFn: () => messageAPI.getWith(activeConv.partner.id).then(r => r.data),
    enabled: !!activeConv?.partner?.id,
    refetchInterval: 3000,
  });

  const { data: patientsRes } = useQuery({
    queryKey: ['patients-msg'],
    queryFn: () => patientAPI.getAll({ limit: 20 }).then(r => r.data),
  });

  const sendMsg = useMutation({
    mutationFn: (content: string) =>
      messageAPI.send({ receiverId: activeConv.partner.id, content }),
    onSuccess: () => {
      setMsgText('');
      qc.invalidateQueries({ queryKey: ['messages', activeConv?.partner?.id] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const patients = patientsRes?.patients || [];

  if (activeConv) {
    return (
      <AppShell>
        <div className="flex items-center gap-3 mb-4">
          <button className="btn btn-secondary btn-sm" onClick={() => setActiveConv(null)}>← Back</button>
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}>
            {activeConv.partner.name?.split(' ').map((n: string) => n[0]).join('').slice(0,2)}
          </div>
          <div>
            <div className="font-medium text-sm">{activeConv.partner.name}</div>
            <div className="text-xs" style={{ color: 'var(--text3)' }}>Patient · Tap to view profile</div>
          </div>
        </div>

        <div className="card flex flex-col" style={{ minHeight: '420px' }}>
          <div className="flex-1 flex flex-col gap-2 mb-3 overflow-y-auto" style={{ maxHeight: '380px' }}>
            {messages.length === 0 && (
              <div className="text-center py-8 text-sm" style={{ color: 'var(--text3)' }}>No messages yet. Start the conversation.</div>
            )}
            {messages.map((m: any) => {
              const isMe = m.senderId === user?.id;
              return (
                <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className="max-w-xs px-3 py-2 rounded-xl text-sm"
                    style={{ background: isMe ? 'var(--accent2)' : 'var(--card2)', color: isMe ? '#fff' : 'var(--text)', borderRadius: isMe ? '12px 12px 4px 12px' : '12px 12px 12px 4px' }}>
                    {m.content}
                  </div>
                  <div className="text-xs mt-0.5 px-1" style={{ color: 'var(--text3)' }}>
                    {format(new Date(m.createdAt), 'HH:mm')}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
            <input className="input flex-1" placeholder="Type a message..."
              value={msgText} onChange={e => setMsgText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && msgText.trim() && sendMsg.mutate(msgText)} />
            <button className="btn btn-primary" onClick={() => msgText.trim() && sendMsg.mutate(msgText)}
              disabled={sendMsg.isPending}>📤</button>
          </div>
        </div>

        {/* Quick responses */}
        <div className="card">
          <div className="text-sm font-semibold mb-2" style={{ color: 'var(--text2)' }}>⚡ Quick responses</div>
          <div className="flex flex-col gap-1.5">
            {[
              "I've reviewed your report. Please keep monitoring your temperature.",
              'Your temperature is concerning. Please call 0800-EBOLA if it goes above 39°C.',
              'Good progress! Continue with your current medication regimen.',
              'Please submit your daily report — I see it\'s overdue.',
              'I\'m scheduling a video consultation for you. Check your appointments.',
            ].map((r, i) => (
              <button key={i} className="btn btn-secondary text-left text-xs justify-start"
                style={{ whiteSpace: 'normal', height: 'auto', padding: '6px 10px' }}
                onClick={() => { setMsgText(r); }}>
                {r}
              </button>
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="section-title">Messages</div>

      {/* Existing conversations */}
      {conversations.length > 0 && (
        <div className="card mb-3">
          <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>💬 Conversations</div>
          {conversations.map((conv: any) => (
            <div key={conv.partner.id}
              className="flex items-center gap-3 p-2.5 rounded-xl mb-1.5 cursor-pointer transition-all"
              style={{ background: 'var(--bg3)', border: '1px solid transparent' }}
              onClick={() => setActiveConv(conv)}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'transparent')}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}>
                {conv.partner.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm">{conv.partner.name}</div>
                <div className="text-xs truncate" style={{ color: 'var(--text3)' }}>
                  {conv.lastMessage?.content}
                </div>
              </div>
              {conv.unreadCount > 0 && (
                <span className="badge badge-red">{conv.unreadCount}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* All patients */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>👥 All patients</div>
        {patients.map((p: any) => (
          <div key={p.id}
            className="flex items-center gap-3 p-2.5 rounded-xl mb-1.5 cursor-pointer transition-all"
            style={{ background: 'var(--bg3)', border: '1px solid transparent' }}
            onClick={() => setActiveConv({ partner: { id: p.userId, name: p.user?.name } })}
            onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border)')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'transparent')}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold border"
              style={{ borderColor: p.riskLevel === 'HIGH' ? 'var(--danger)' : p.riskLevel === 'MEDIUM' ? 'var(--warn)' : 'var(--success)', color: p.riskLevel === 'HIGH' ? 'var(--danger)' : p.riskLevel === 'MEDIUM' ? 'var(--warn)' : 'var(--success)' }}>
              {p.user?.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
            </div>
            <div className="flex-1">
              <div className="font-medium text-sm">{p.user?.name}</div>
              <div className="text-xs" style={{ color: 'var(--text3)' }}>{p.location}</div>
            </div>
            <span className={`badge text-xs ${p.riskLevel === 'HIGH' ? 'badge-red' : p.riskLevel === 'MEDIUM' ? 'badge-yellow' : 'badge-green'}`}>
              {p.riskLevel}
            </span>
          </div>
        ))}
        {patients.length === 0 && (
          <div className="text-sm text-center py-6" style={{ color: 'var(--text3)' }}>No patients yet</div>
        )}
      </div>
    </AppShell>
  );
}
