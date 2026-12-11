import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Bell, ChevronDown, History, LogOut, Send } from 'lucide-react';
import { Sidebar, type AppPage } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { GoogleSheetCard } from './components/GoogleSheetCard';
import { ContactsTable } from './components/ContactsTable';
import { ContactsManager } from './components/ContactsManager';
import { TemplatePanel } from './components/TemplatePanel';
import { MessagePreview } from './components/MessagePreview';
import { CampaignSettings, type DeliveryMode } from './components/CampaignSettings';
import { CampaignStatus } from './components/CampaignStatus';
import { CampaignHistory } from './components/CampaignHistory';
import { Login } from './components/Login';
import { TemplateManager } from './components/TemplateManager';
import { TestMessageDialog } from './components/TestMessageDialog';
import { SeriesSelectionPanel } from './components/SeriesSelectionPanel';
import { UserManagement } from './components/UserManagement';
import { InvitePasswordSetup } from './components/InvitePasswordSetup';
import { cancelCampaign, getCampaignClone, getCampaigns, getCampaignStatus, getContacts, getCurrentStaffProfile, getDashboardStats, getMessageSeries, getMessageSeriesSchedules, getRecurringCampaigns, getStaffUsers, getTemplates, rescheduleCampaign, scheduleMessageSeries, sendCampaign, updateMessageSeriesSchedule, updateRecurringCampaign } from './lib/api';
import { countryKey } from './lib/country';
import { supabase } from './lib/supabase';
import type { CampaignSummary, Contact, ContactSource, LanguageFilter, DashboardStats, MessageSeries, MessageSeriesScheduleSummary, RecipientStatus, RecurringCampaignSummary, StaffProfile, StaffUserProfile, WhatsAppTemplate } from './types';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [profileReady, setProfileReady] = useState(!supabase);
  const [profile, setProfile] = useState<StaffProfile | null>(supabase ? null : {
    id: 'local-development',
    email: 'local@development.test',
    fullName: 'Local Development',
    role: 'admin',
    mustSetPassword: false,
  });
  const [profileError, setProfileError] = useState('');
  const [inviteMode, setInviteMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const search = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    return search.get('invite') === '1'
      || search.get('type') === 'invite'
      || hash.get('type') === 'invite'
      || (search.get('invite') === '1' && Boolean(hash.get('access_token')));
  });
  const [page, setPage] = useState<AppPage>('dashboard');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactSource, setContactSource] = useState<ContactSource>('sheet');
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [messageSeries, setMessageSeries] = useState<MessageSeries[]>([]);
  const [selectedSeriesId, setSelectedSeriesId] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [variables, setVariables] = useState<Record<string,string>>({});
  const [mediaUrl, setMediaUrl] = useState('');
  const [campaignName, setCampaignName] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('now');
  const [recurrenceDays, setRecurrenceDays] = useState(30);
  const [syncedAt, setSyncedAt] = useState('');
  const [query, setQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const changeCountryFilter = (value: string) => {
    if (value !== countryFilter) setSelected(new Set());
    setCountryFilter(value);
  };
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>('all');
  const changeLanguageFilter = (value: LanguageFilter) => {
    if (value !== languageFilter) setSelected(new Set());
    setLanguageFilter(value);
  };
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [seriesScheduleSuccess, setSeriesScheduleSuccess] = useState('');
  const [cloneNotice, setCloneNotice] = useState('');
  const [cloneReviewRequired, setCloneReviewRequired] = useState(false);
  const [contactError, setContactError] = useState('');
  const [templateError, setTemplateError] = useState('');
  const [statusRows, setStatusRows] = useState<RecipientStatus[]>([]);
  const [campaignId, setCampaignId] = useState('');
  const [statusError, setStatusError] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [recurringCampaigns, setRecurringCampaigns] = useState<RecurringCampaignSummary[]>([]);
  const [messageSeriesSchedules, setMessageSeriesSchedules] = useState<MessageSeriesScheduleSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [templateManagerOpen, setTemplateManagerOpen] = useState(false);
  const [testMessageOpen, setTestMessageOpen] = useState(false);
  const [staffUsers, setStaffUsers] = useState<StaffUserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  const chosenContacts = useMemo(
    () => contacts.filter((contact) => selected.has(contact.id) && contact.status === 'Active' &&
      (!countryFilter || contactSource !== 'sheet' || countryKey(contact.country) === countryFilter) &&
      (contactSource !== 'sheet' || languageFilter === 'all' ||
        (languageFilter === 'unassigned' ? !contact.language : contact.language === languageFilter))),
    [contacts, selected, contactSource, languageFilter, countryFilter],
  );
  const uniqueChosenContacts = useMemo(() => {
    const byPhone = new Map<string, Contact>();
    for (const contact of chosenContacts) {
      const phone = contact.phone.trim();
      if (phone && !byPhone.has(phone)) byPhone.set(phone, contact);
    }
    return Array.from(byPhone.values());
  }, [chosenContacts]);
  const duplicateContactCount = chosenContacts.length - uniqueChosenContacts.length;
  const template = templates.find((item) => item.id === selectedTemplateId);
  const selectedSeries = messageSeries.find((item) => item.id === selectedSeriesId);
  const contentSelected = deliveryMode === 'series' ? Boolean(selectedSeries) : Boolean(template);
  const currentStep = campaignId ? 4 : contentSelected ? 3 : selected.size ? 2 : 1;

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => setSession(nextSession),
    );
    return () => subscription.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    if (!authReady) return;

    if (!session) {
      setProfile(null);
      setProfileError('');
      setProfileReady(true);
      return;
    }

    setProfileReady(false);
    setProfileError('');

    void getCurrentStaffProfile()
      .then((data) => {
        setProfile(data.profile);
        setProfileReady(true);
        if (data.profile.role !== 'admin' && page === 'users') {
          setPage('whatsapp');
        }
      })
      .catch((err) => {
        setProfile(null);
        setProfileError(err instanceof Error ? err.message : 'Unable to verify account access.');
        setProfileReady(true);
      });
  }, [authReady, session?.user.id]);

  const applyContacts = (nextContacts: Contact[], nextSyncedAt: string) => {
    setContacts(nextContacts);
    setSyncedAt(nextSyncedAt);
    const activeIds = new Set(
      nextContacts.filter((contact) => contact.status === 'Active').map((contact) => contact.id),
    );
    setSelected((previous) => new Set([...previous].filter((id) => activeIds.has(id))));
  };

  const refreshContacts = async (source: ContactSource = contactSource) => {
    setLoadingContacts(true);
    setContactError('');
    try {
      const data = await getContacts(source);
      applyContacts(data.contacts, data.syncedAt);
    } catch (err) {
      setContacts([]);
      setSyncedAt('');
      setSelected(new Set());
      setContactError(err instanceof Error ? err.message : 'Unable to load contacts.');
    } finally {
      setLoadingContacts(false);
    }
  };

  const changeContactSource = (source: ContactSource) => {
    if (loadingContacts) return;
    if (source === contactSource) {
      void refreshContacts(source);
      return;
    }
    setContactSource(source);
    setLanguageFilter('all');
    setCountryFilter('');
    setSelected(new Set());
    setContacts([]);
    setSyncedAt('');
    setQuery('');
    setCampaignId('');
    setStatusRows([]);
    setSeriesScheduleSuccess('');
    void refreshContacts(source);
  };

  const refreshTemplates = async () => {
    setLoadingTemplates(true);
    setTemplateError('');
    try {
      const data = await getTemplates();
      setTemplates(data.templates);
    } catch (err) {
      setTemplateError(err instanceof Error ? err.message : 'Unable to load WhatsApp templates.');
    } finally {
      setLoadingTemplates(false);
    }
  };

  const refreshMessageSeries = async () => {
    try {
      const data = await getMessageSeries();
      setMessageSeries(data.series);
      setSelectedSeriesId((current) =>
        data.series.some((item) => item.id === current && item.status === 'READY') ? current : ''
      );
    } catch (err) {
      setTemplateError(err instanceof Error ? err.message : 'Unable to load message series.');
    }
  };

  const refreshDashboard = async () => {
    setDashboardLoading(true);
    setDashboardError('');
    try {
      const data = await getDashboardStats();
      setDashboardStats(data.dashboard);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
    } finally {
      setDashboardLoading(false);
    }
  };

  const refreshStaffUsers = async () => {
    if (profile?.role !== 'admin') return;
    setUsersLoading(true);
    setUsersError('');
    try {
      const data = await getStaffUsers();
      setStaffUsers(data.users);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Unable to load user profiles.');
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (!authReady || !profileReady || (supabase && (!session || !profile))) return;
    void refreshContacts();
    void refreshTemplates();
    void refreshMessageSeries();
  }, [authReady, profileReady, session?.user.id, profile?.id]);

  useEffect(() => {
    if (page === 'dashboard') {
      void refreshDashboard();
    }
    if (page === 'users' && profile?.role === 'admin') {
      void refreshStaffUsers();
    }
  }, [page, profile?.role]);

  useEffect(() => {
    setStatusError('');
    if (!campaignId) return;
    let cancelled = false;
    let timer: number | undefined;
    const poll = async () => {
      let continuePolling = true;
      try {
        const data = await getCampaignStatus(campaignId);
        if (cancelled) return;
        setStatusRows(data.recipients);
        setStatusError(data.recipients.length ? '' : 'No recipient records found for this campaign. Delivery cannot be confirmed.');
        continuePolling = !data.recipients.length
          || data.recipients.some((row) => ['Queued', 'Processing', 'Sent', 'Delivered'].includes(row.status));
      } catch (err) {
        if (cancelled) return;
        setStatusError(err instanceof Error ? err.message : 'Unable to refresh delivery status.');
      }
      if (!cancelled && continuePolling) timer = window.setTimeout(poll, 10_000);
    };
    void poll();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [campaignId]);

  const toggle = (id: string) => setSelected((previous) => {
    const next = new Set(previous);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const toggleAll = (ids: string[]) => setSelected((previous) => {
    const next = new Set(previous);
    const allSelected = ids.length > 0 && ids.every((id) => next.has(id));
    ids.forEach((id) => allSelected ? next.delete(id) : next.add(id));
    return next;
  });

  const send = async () => {
    setSeriesScheduleSuccess('');
    if (cloneReviewRequired) return setError('Review the cloned campaign and confirm the details before sending.');
    if (!campaignName.trim()) return setError('Enter a campaign name.');
    if (!uniqueChosenContacts.length) return setError('Select at least one active contact with a valid phone number.');

    // When different selected contact records share a number, explicitly review
    // the retained record before sending personalized content to that number.
    const retainedByPhone = new Map(uniqueChosenContacts.map((contact) => [contact.phone.trim(), contact]));
    const conflicts = chosenContacts.filter((contact) => {
      const retained = retainedByPhone.get(contact.phone.trim());
      return retained && (retained.name !== contact.name || retained.category !== contact.category);
    });
    if (conflicts.length) {
      const examples = conflicts.slice(0, 8).map((contact) => {
        const retained = retainedByPhone.get(contact.phone.trim())!;
        return '+' + contact.phone + ': use ' + retained.name + ' (' + retained.category + ') instead of ' + contact.name + ' (' + contact.category + ')';
      }).join('\n');
      if (!window.confirm('Some selected contacts share a phone number but have different names or categories. Only one message per number will be sent.\n\n' + examples + (conflicts.length > 8 ? '\n…and more duplicate records.' : '') + '\n\nContinue with the first selected record for each number? Cancel to adjust your selection.')) return;
    }

    if (deliveryMode === 'series') {
      if (!selectedSeries) return setError('Choose a ready Message Series.');
      if (!scheduledAt) return setError('Choose the series start date and default time.');

      setSending(true);
      setError('');
      try {
        await scheduleMessageSeries({
          name: campaignName,
          seriesId: selectedSeries.id,
          contactIds: uniqueChosenContacts.map((contact) => contact.id),
          startAt: new Date(scheduledAt).toISOString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          contactSource,
          countryFilter: contactSource === 'sheet' ? countryFilter || undefined : undefined,
        });

        const schedulesData = await getMessageSeriesSchedules();
        setMessageSeriesSchedules(schedulesData.schedules);
        setCampaignId('');
        setStatusRows([]);
        setSeriesScheduleSuccess(
          `"${campaignName.trim()}" is scheduled successfully. Check Campaign History to view and manage the message series.`,
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to schedule message series.');
      } finally {
        setSending(false);
      }
      return;
    }

    if (!template) return setError('Choose an approved WhatsApp template.');
    if (
      template.variables > 0 &&
      Array.from({ length: template.variables }, (_, i) => variables[String(i + 1)])
        .some((value) => !value?.trim())
    ) {
      return setError('Fill every required template variable. You can use {{name}}, {{phone}} or {{category}}.');
    }
    if (deliveryMode !== 'now' && !scheduledAt) {
      return setError('Choose the date and time for this scheduled campaign.');
    }
    if (deliveryMode === 'daily' && (recurrenceDays < 1 || recurrenceDays > 90)) {
      return setError('Daily recurrence must be between 1 and 90 days.');
    }
    if (
      template.headerType &&
      ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(template.headerType) &&
      !mediaUrl.trim()
    ) {
      return setError(`Add the public ${template.headerType.toLowerCase()} URL required by this template.`);
    }

    setSending(true);
    setError('');
    try {
      const data = await sendCampaign({
        name: campaignName,
        templateName: template.name,
        templateLanguage: template.language,
        contactIds: uniqueChosenContacts.map((contact) => contact.id),
        contactChoices: uniqueChosenContacts.map(({ id, name, phone, category }) => ({ id, name, phone, category })),
        variableValues: variables,
        mediaUrl: mediaUrl.trim() || undefined,
        scheduledAt: deliveryMode !== 'now' && scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        recurrenceDays: deliveryMode === 'daily' ? recurrenceDays : undefined,
        contactSource,
        countryFilter: contactSource === 'sheet' ? countryFilter || undefined : undefined,
      });
      setCampaignId(data.campaignId || '');
      setStatusRows(data.recurring ? [] : data.recipients);
      if (data.recurring) {
        const recurringData = await getRecurringCampaigns();
        setRecurringCampaigns(recurringData.recurringCampaigns);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Campaign failed.');
    } finally {
      setSending(false);
    }
  };

  const refreshHistory = async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const [campaignData, recurringData, seriesScheduleData] = await Promise.all([
        getCampaigns(),
        getRecurringCampaigns(),
        getMessageSeriesSchedules(),
      ]);
      setCampaigns(campaignData.campaigns);
      setRecurringCampaigns(recurringData.recurringCampaigns);
      setMessageSeriesSchedules(seriesScheduleData.schedules);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : 'Unable to load campaign history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const openHistory = async () => {
    setHistoryOpen(true);
    await refreshHistory();
  };

  const cloneCampaign = async (campaign: CampaignSummary) => {
    if (sending || loadingContacts || loadingTemplates) {
      throw new Error('Finish the current campaign or refresh before cloning.');
    }
    if (!campaignId && (campaignName.trim() || selected.size || selectedTemplateId || selectedSeriesId)) {
      if (!window.confirm('Replace the current unsent campaign editor with a copy of "' + campaign.name + '"?')) return;
    }
    const copy = await getCampaignClone(campaign.id);
    const [contactData, templateData] = await Promise.all([
      getContacts(copy.source),
      getTemplates(),
    ]);
    const approved = templateData.templates.find((item) =>
      item.name === copy.templateName && item.language === copy.templateLanguage && item.status === 'APPROVED',
    );

    // Match the historical identity, not merely the phone. Collapse identical
    // duplicates, but leave conflicting matching identities for manual review.
    const key = (name: string, phone: string) => JSON.stringify([name.trim().toLowerCase(), phone.trim()]);
    const historical = new Set(copy.recipients.map((row) => key(row.name, row.phone)));
    const groups = new Map<string, Contact[]>();
    for (const contact of contactData.contacts) {
      const phone = contact.phone.trim();
      if (contact.status !== 'Active' || !phone || !historical.has(key(contact.name, phone))) continue;
      const group = groups.get(phone) || [];
      group.push(contact);
      groups.set(phone, group);
    }
    const matched = Array.from(groups.values()).filter((group) =>
      group.every((contact) => contact.name === group[0].name && contact.category === group[0].category)
    ).map((group) => group[0]);
    const restored: Record<string, string> = {};
    if (approved) {
      for (let i = 1; i <= approved.variables; i++) {
        const index = String(i);
        if (copy.variableValues[index]) restored[index] = copy.variableValues[index];
      }
    }
    const missing = approved ? approved.variables - Object.keys(restored).length : 0;

    setContacts(contactData.contacts);
    setSyncedAt(contactData.syncedAt);
    setContactSource(copy.source);
    setLanguageFilter('all');
    setCountryFilter('');
    setQuery('');
    setSelected(new Set(matched.map((contact) => contact.id)));
    setTemplates(templateData.templates);
    setSelectedTemplateId(approved?.id || '');
    setSelectedSeriesId('');
    setVariables(restored);
    setMediaUrl(approved ? copy.mediaUrl : '');
    setCampaignName(copy.name.slice(0, 113) + ' (Copy)');
    setDeliveryMode('now');
    setScheduledAt('');
    setRecurrenceDays(30);
    setCampaignId('');
    setStatusRows([]);
    setSeriesScheduleSuccess('');
    setError('');
    setContactError('');
    setTemplateError('');
    setCloneReviewRequired(true);
    setCloneNotice([
      'Campaign copied into the editor. Nothing has been sent or scheduled.',
      matched.length + ' of ' + copy.totalRecipients + ' original recipients selected.',
      groups.size > matched.length ? 'Some matching contacts have conflicting names or categories; select the intended record manually.' : '',
      !copy.audienceRecoverable ? 'Original contact source could not be verified; select recipients manually.' : '',
      !approved ? 'Original template is no longer approved or available; choose a new template.' : '',
      missing > 0 ? missing + ' variable(s) could not be safely recovered; fill them in.' : '',
      'Review all recipients, variables and media before sending. Choose a new schedule if needed.',
    ].filter(Boolean).join(' '));
    setHistoryOpen(false);
    setPage('whatsapp');
  };

  const cancelScheduledCampaign = async (campaign: CampaignSummary) => {
    await cancelCampaign(campaign.id);
    const data = await getCampaigns();
    setCampaigns(data.campaigns);
  };

  const rescheduleScheduledCampaign = async (
    campaign: CampaignSummary,
    nextScheduledAt: string,
    timezone: string,
  ) => {
    await rescheduleCampaign(campaign.id, nextScheduledAt, timezone);
    const data = await getCampaigns();
    setCampaigns(data.campaigns);
  };

  const updateRecurringSchedule = async (
    campaign: RecurringCampaignSummary,
    action: 'pause' | 'resume' | 'cancel',
  ) => {
    await updateRecurringCampaign(campaign.id, action);
    const data = await getRecurringCampaigns();
    setRecurringCampaigns(data.recurringCampaigns);
  };

  const updateSeriesSchedule = async (
    schedule: MessageSeriesScheduleSummary,
    action: 'pause' | 'resume' | 'cancel',
  ) => {
    await updateMessageSeriesSchedule(schedule.id, action);
    const data = await getMessageSeriesSchedules();
    setMessageSeriesSchedules(data.schedules);
  };

  if (inviteMode) {
    return <InvitePasswordSetup onComplete={() => setInviteMode(false)} />;
  }

  if (!authReady || (session && !profileReady)) return <div className="app-loading">Loading…</div>;
  if (supabase && !session) return <Login />;

  if (session && profile?.mustSetPassword) {
    return <InvitePasswordSetup onComplete={() => setInviteMode(false)} />;
  }

  if (supabase && session && !profile) {
    return (
      <div className="login-page">
        <div className="login-card access-denied-card">
          <h1>Access Unavailable</h1>
          <p>{profileError || 'This account does not have active dashboard access.'}</p>
          <button className="send-btn" onClick={() => void supabase.auth.signOut()}>
            <LogOut size={17}/> Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        isAdmin={profile?.role === 'admin'}
        onNavigate={setPage}
        onHistory={openHistory}
        onTemplates={() => setTemplateManagerOpen(true)}
      />

      <main className="main">
        <header className="topbar">
          <div>
            <span>
              {page === 'dashboard' ? 'Overview' : page === 'contacts' ? 'Contacts' : page === 'users' ? 'Administration' : 'Campaigns'}
            </span>
            <b>›</b>
            <span>
              {page === 'dashboard' ? 'Dashboard' : page === 'contacts' ? (contactSource === 'flowlu' ? 'Flowlu CRM' : 'Excel Sheet') : page === 'users' ? 'Users & Access' : 'New Campaign'}
            </span>
          </div>
          <div className="user">
            <Bell size={18}/>
            <span className="avatar">
              {(profile?.fullName || profile?.email || 'Team')
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join('') || 'ST'}
            </span>
            <div className="topbar-profile">
              <b>{profile?.fullName || profile?.email || 'Local Team'}</b>
              <span>{profile?.role === 'admin' ? 'Admin' : 'Team'}</span>
            </div>
            <ChevronDown size={15}/>
            {supabase && (
              <button
                className="icon-btn"
                title="Sign out"
                onClick={() => void supabase?.auth.signOut()}
              >
                <LogOut size={17}/>
              </button>
            )}
          </div>
        </header>

        <div className="content">
          {page === 'dashboard' ? (
            <Dashboard
              stats={dashboardStats}
              contacts={contacts}
              templates={templates}
              loading={dashboardLoading}
              error={dashboardError}
              onRefresh={refreshDashboard}
              onNewCampaign={() => setPage('whatsapp')}
              onHistory={openHistory}
            />
          ) : page === 'users' && profile?.role === 'admin' ? (
            <UserManagement
              currentProfile={profile}
              users={staffUsers}
              loading={usersLoading}
              error={usersError}
              onRefresh={refreshStaffUsers}
            />
          ) : page === 'contacts' ? (
            <ContactsManager
              contacts={contacts}
              syncedAt={syncedAt}
              loading={loadingContacts}
              error={contactError}
              onRefresh={refreshContacts}
              onChanged={applyContacts}
              source={contactSource}
              onSourceChange={changeContactSource}
            />
          ) : (
            <>
              <div className="page-head">
                <div>
                  <h1>WhatsApp Campaign</h1>
                  <p>{contactSource === 'flowlu' ? 'Flowlu CRM' : 'Excel / Google Sheet'} contacts → WhatsApp Official templates → delivery tracking</p>
                </div>
                <button className="btn secondary" onClick={openHistory}>
                  <History size={16}/> Campaign History
                </button>
              </div>

              {error && <div className="alert">{error}</div>}
              {cloneNotice && (
                <div className="card" role="status">
                  <b>Cloned campaign — review before sending</b>
                  <p>{cloneNotice}</p>
                  {cloneReviewRequired && (
                    <button type="button" className="btn secondary" onClick={() => {
                      setCloneReviewRequired(false);
                      setCloneNotice('');
                      setError('');
                    }}>I have reviewed the copy</button>
                  )}
                </div>
              )}

              <div className="progress">
                {[['1','Select Contacts'],['2','Choose Content'],['3','Compose & Preview'],['4','Send & Track']]
                  .map(([step,label], index) => (
                    <div key={step} style={{display:'contents'}}>
                      <div className={`progress-item ${currentStep === Number(step) ? 'active' : currentStep > Number(step) ? 'complete' : ''}`}>
                        <b>{step}</b><span>{label}</span>
                      </div>
                      {index < 3 && <div className="line"/>}
                    </div>
                  ))}
              </div>

              <div className="dashboard-grid">
                <div className="left-col">
                  <GoogleSheetCard
                    source={contactSource}
                    syncedAt={syncedAt}
                    loading={loadingContacts}
                    onRefresh={() => void refreshContacts(contactSource)}
                    onSourceChange={changeContactSource}
                    error={contactError}
                  />
                  <ContactsTable
                    contacts={contacts}
                    source={contactSource}
                    selected={selected}
                    onToggle={toggle}
                    onToggleAll={toggleAll}
                    query={query}
                    setQuery={setQuery}
                    countryFilter={countryFilter}
                    onCountryFilterChange={changeCountryFilter}
                    languageFilter={languageFilter}
                    onLanguageFilterChange={changeLanguageFilter}
                  />
                  <CampaignSettings
                    name={campaignName}
                    setName={setCampaignName}
                    scheduledAt={scheduledAt}
                    setScheduledAt={setScheduledAt}
                    deliveryMode={deliveryMode}
                    setDeliveryMode={setDeliveryMode}
                    recurrenceDays={recurrenceDays}
                    setRecurrenceDays={setRecurrenceDays}
                  />
                </div>

                <div className="right-col">
                  {deliveryMode === 'series' ? (
                    <SeriesSelectionPanel
                      series={messageSeries}
                      selectedId={selectedSeriesId}
                      onSelect={(id) => {
                        setSelectedSeriesId(id);
                        setCampaignId('');
                        setStatusRows([]);
                      }}
                      templates={templates}
                      contact={chosenContacts[0]}
                    />
                  ) : (
                    <>
                  <TemplatePanel
                    templates={templates}
                    selectedId={selectedTemplateId}
                    onSelect={(id) => {
                      setSelectedTemplateId(id);
                      setVariables({});
                      setMediaUrl('');
                      setCampaignId('');
                      setStatusRows([]);
                    }}
                    variableValues={variables}
                    onVariableChange={(index,value) =>
                      setVariables((previous) => ({ ...previous, [String(index)]: value }))
                    }
                    mediaUrl={mediaUrl}
                    onMediaUrlChange={setMediaUrl}
                    loading={loadingTemplates}
                    error={templateError}
                  />
                  <MessagePreview
                    template={template}
                    values={variables}
                    contact={chosenContacts[0]}
                    mediaUrl={mediaUrl}
                  />
                    </>
                  )}
                  <div className="campaign-action-row">
                    {deliveryMode !== 'series' ? (
                      <button
                        className="btn test-send-btn"
                        onClick={() => setTestMessageOpen(true)}
                        disabled={!template}
                      >
                        <Send size={17}/> Send Test Message
                      </button>
                    ) : (
                      <div className="series-send-info">
                        {selectedSeries ? selectedSeries.steps.length + ' different daily messages' : 'Choose a message series'}
                      </div>
                    )}
                    <button className="send-btn campaign-send-btn" onClick={send} disabled={sending || cloneReviewRequired}>
                      <Send size={19}/>
                      {sending
                        ? 'Processing…'
                        : deliveryMode === 'series'
                          ? 'Schedule Message Series'
                          : deliveryMode === 'daily'
                            ? 'Schedule Daily Campaign'
                            : deliveryMode === 'once'
                              ? 'Schedule WhatsApp Campaign'
                              : 'Send WhatsApp Message'}
                    </button>
                  </div>
                  {deliveryMode === 'series' && seriesScheduleSuccess && (
                    <div className="series-schedule-success-row">
                      <div aria-hidden="true" />
                      <div className="series-schedule-success" role="status" aria-live="polite">
                        <div>
                          <b>Message series scheduled</b>
                          <span>{seriesScheduleSuccess}</span>
                        </div>
                        <button
                          type="button"
                          className="series-schedule-history-link"
                          onClick={() => void openHistory()}
                        >
                          View Campaign History →
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="send-meta">
                    Selected contacts: <b>{chosenContacts.length}</b> &nbsp;|&nbsp; Unique recipients: <b>{uniqueChosenContacts.length}</b>
                    {duplicateContactCount > 0 && <> &nbsp;|&nbsp; <b>{duplicateContactCount} duplicate record{duplicateContactCount === 1 ? '' : 's'} excluded</b></>}
                    {' '}&nbsp;|&nbsp; {deliveryMode === 'series' ? 'Series' : 'Template'}:{' '}
                    <b>
                      {deliveryMode === 'series'
                        ? selectedSeries?.name || '—'
                        : template ? `${template.name} · ${template.language}` : '—'}
                    </b>
                  </div>
                </div>
              </div>

              <CampaignStatus rows={statusRows} campaignId={campaignId} error={statusError}/>
            </>
          )}
        </div>
      </main>

      <CampaignHistory
        open={historyOpen}
        campaigns={campaigns}
        recurringCampaigns={recurringCampaigns}
        messageSeriesSchedules={messageSeriesSchedules}
        loading={historyLoading}
        error={historyError}
        onClose={() => setHistoryOpen(false)}
        onRefresh={refreshHistory}
        onClone={cloneCampaign}
        onCancel={cancelScheduledCampaign}
        onReschedule={rescheduleScheduledCampaign}
        onRecurringAction={updateRecurringSchedule}
        onMessageSeriesAction={updateSeriesSchedule}
      />
      <TemplateManager
        open={templateManagerOpen}
        onClose={() => setTemplateManagerOpen(false)}
        isAdmin={profile?.role === 'admin'}
        onChanged={async () => {
          await refreshTemplates();
          await refreshMessageSeries();
        }}
      />
      <TestMessageDialog
        open={testMessageOpen}
        template={template}
        variableValues={variables}
        mediaUrl={mediaUrl}
        onClose={() => setTestMessageOpen(false)}
      />
    </div>
  );
}
