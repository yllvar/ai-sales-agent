# SyncPOS Agents Page - UI/UX Design & Implementation Plan

**Version:** 1.0  
**Date:** 2025-12-12  
**Status:** 🎨 **DESIGN PHASE**

---

## 🎯 Overview

Transform the current "Technologies" page into **"SyncPOS Agents"** - a centralized control center where tenants can:
- View all 6 AI agents
- Activate/deactivate agents
- Configure agent parameters
- Monitor agent performance
- View usage analytics

---

## 🎨 UI/UX Design Specification

### Page Structure

```
┌─────────────────────────────────────────────────────────────┐
│  SyncPOS Agents                    [🔔 Notifications] [👤]  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  🤖 Your AI Operations Team                            │ │
│  │  Activate and configure intelligent agents to          │ │
│  │  automate operations, boost revenue, and reduce costs  │ │
│  │                                                         │ │
│  │  [📊 View Analytics]  [📚 Learn More]                  │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Quick Stats                                          │   │
│  │  ✅ 3 Active Agents  |  💰 +RM4,200 saved this month │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │   Agent 1   │  │   Agent 2   │  │   Agent 3   │         │
│  │   [Card]    │  │   [Card]    │  │   [Card]    │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│                                                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │   Agent 4   │  │   Agent 5   │  │   Agent 6   │         │
│  │   [Card]    │  │   [Card]    │  │   [Card]    │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎴 Agent Card Design

### Card States

#### 1. **Inactive State** (Agent Not Activated)
```
┌────────────────────────────────────────────┐
│  🤖 [Agent Icon]                    [OFF]  │
│                                             │
│  Conversational BI Agent                    │
│  Ask your business anything                 │
│                                             │
│  💡 Benefits:                               │
│  • 10x faster insights                      │
│  • No SQL required                          │
│  • Real-time answers                        │
│                                             │
│  💰 ROI: +RM800/month                       │
│                                             │
│  [Activate Agent] [Learn More]              │
└────────────────────────────────────────────┘
```

#### 2. **Active State** (Agent Running)
```
┌────────────────────────────────────────────┐
│  🤖 [Agent Icon]              [ON] ✅      │
│                                             │
│  Conversational BI Agent                    │
│  Active since: Dec 1, 2025                  │
│                                             │
│  📊 This Month:                             │
│  • 247 queries answered                     │
│  • 3.2s avg response time                   │
│  • 94% accuracy rate                        │
│                                             │
│  [Configure] [View Analytics] [Deactivate]  │
└────────────────────────────────────────────┘
```

#### 3. **Configuration Modal** (When clicking "Configure")
```
┌──────────────────────────────────────────────────┐
│  ⚙️ Configure: Conversational BI Agent           │
├──────────────────────────────────────────────────┤
│                                                   │
│  Response Style                                   │
│  ○ Concise  ● Detailed  ○ Technical              │
│                                                   │
│  Data Access                                      │
│  ☑ Sales Data                                    │
│  ☑ Inventory Data                                │
│  ☑ Staff Performance                             │
│  ☐ Financial Reports (Owner only)                │
│                                                   │
│  Query Limits                                     │
│  [Unlimited ▼]                                    │
│                                                   │
│  Notification Preferences                         │
│  ☑ Daily summary email                           │
│  ☑ Alert on unusual patterns                     │
│                                                   │
│  [Cancel]  [Save Changes]                        │
└──────────────────────────────────────────────────┘
```

---

## 🤖 The 6 AI Agents - Card Specifications

### Agent 1: Conversational BI Agent
**"Ask SyncPOS" Data Co-Pilot**

**Card Content:**
- **Icon**: 💬 (Chat bubble with sparkles)
- **Title**: "Conversational BI Agent"
- **Tagline**: "Ask your business anything"
- **Description**: "Get instant answers to complex business questions using natural language"

**Benefits (Inactive State):**
- 10x faster insights
- No SQL/Excel skills required
- Real-time data analysis
- Multi-factor correlation

**Metrics (Active State):**
- Queries answered this month
- Average response time
- Accuracy rate
- Most asked questions

**Configuration Options:**
- Response style (Concise/Detailed/Technical)
- Data access permissions
- Query limits
- Notification preferences

**Pricing Tier**: AI Pro (RM300/month)

---

### Agent 2: Voice Ordering Assistant
**Gemini Voice Order Agent**

**Card Content:**
- **Icon**: 🎤 (Microphone with AI waves)
- **Title**: "Voice Ordering Assistant"
- **Tagline**: "Speak orders, not type them"
- **Description**: "Process complex orders using natural voice commands"

**Benefits (Inactive State):**
- 40% faster order entry
- 95% accuracy on modifications
- Hands-free operation
- Multilingual support

**Metrics (Active State):**
- Orders processed by voice
- Time saved per order
- Accuracy rate
- Most common voice commands

**Configuration Options:**
- Language selection (English/Malay/Mandarin)
- Voice sensitivity
- Confirmation mode (Auto/Manual)
- Terminal assignment

**Pricing Tier**: AI Pro (RM300/month)

---

### Agent 3: Workflow & SOP Generator
**SOP Automation & Task Orchestrator**

**Card Content:**
- **Icon**: 📋 (Checklist with AI badge)
- **Title**: "Workflow & SOP Generator"
- **Tagline**: "Automate your operations"
- **Description**: "Generate dynamic checklists and SOPs tailored to your business"

**Benefits (Inactive State):**
- 100% checklist compliance
- 2-3 hours saved per week
- Digital accountability
- Instant incident protocols

**Metrics (Active State):**
- SOPs generated this month
- Tasks completed on time
- Average completion rate
- Staff compliance score

**Configuration Options:**
- SOP templates (Opening/Closing/Cleaning/Safety)
- Priority levels
- Assignment rules
- Notification timing

**Pricing Tier**: AI Pro (RM300/month)

---

### Agent 4: Predictive Inventory Agent
**Dynamic Restock Predictor**

**Card Content:**
- **Icon**: 📦 (Box with prediction graph)
- **Title**: "Predictive Inventory Agent"
- **Tagline**: "Never run out, never waste"
- **Description**: "AI-powered demand forecasting with weather and event intelligence"

**Benefits (Inactive State):**
- 15-25% waste reduction
- 90%+ in-stock rate
- +5-8% revenue from prevented stockouts
- Automated restock alerts

**Metrics (Active State):**
- Waste reduced this month
- Stockouts prevented
- Prediction accuracy
- Money saved

**Configuration Options:**
- Forecast horizon (3/7/14 days)
- Safety stock levels
- Auto-order threshold
- External data sources (Weather/Events)

**Pricing Tier**: AI Pro (RM300/month)

---

### Agent 5: Dynamic Upsell Engine
**Contextual Sales Recommender**

**Card Content:**
- **Icon**: 💰 (Money with sparkles)
- **Title**: "Dynamic Upsell Engine"
- **Tagline**: "Sell more, naturally"
- **Description**: "Context-aware personalized recommendations that boost AOV"

**Benefits (Inactive State):**
- +12-18% average order value
- 3-5x higher conversion vs generic upsells
- Personalized customer experience
- High-margin item prioritization

**Metrics (Active State):**
- Upsells accepted this month
- Average order value increase
- Conversion rate
- Revenue generated

**Configuration Options:**
- Recommendation aggressiveness (Low/Medium/High)
- Product priority (Margin/Popularity/Inventory)
- Customer segments
- Display timing

**Pricing Tier**: AI Pro (RM300/month)

---

### Agent 6: Anomaly & Fraud Detection
**Transactional Security Sentinel**

**Card Content:**
- **Icon**: 🛡️ (Shield with AI eye)
- **Title**: "Anomaly & Fraud Detection"
- **Tagline**: "Protect your profits 24/7"
- **Description**: "Proactive monitoring for fraud, theft, and operational errors"

**Benefits (Inactive State):**
- 5-10% shrinkage reduction
- Real-time fraud alerts
- Employee accountability
- Automated audit trails

**Metrics (Active State):**
- Anomalies detected this month
- Fraud incidents prevented
- Money saved
- Alert response time

**Configuration Options:**
- Sensitivity level (Low/Medium/High)
- Alert thresholds
- Notification recipients
- Auto-actions (Flag/Suspend/Alert only)

**Pricing Tier**: AI Pro (RM300/month)

---

## 🎨 Visual Design System

### Color Coding by Agent Status

| Status | Color | Badge |
|--------|-------|-------|
| **Inactive** | Gray (#6B7280) | OFF (Gray badge) |
| **Active** | Green (#10B981) | ON ✅ (Green badge) |
| **Configuring** | Blue (#3B82F6) | ⚙️ (Blue badge) |
| **Error** | Red (#EF4444) | ⚠️ (Red badge) |
| **Limited** | Yellow (#F59E0B) | ⏸️ (Yellow badge - quota reached) |

### Agent Icon Design

Each agent gets a unique, recognizable icon:
1. **Conversational BI**: 💬 Chat bubble with sparkles
2. **Voice Ordering**: 🎤 Microphone with sound waves
3. **Workflow SOP**: 📋 Checklist with checkmarks
4. **Predictive Inventory**: 📦 Box with upward trend arrow
5. **Dynamic Upsell**: 💰 Money bag with growth chart
6. **Anomaly Detection**: 🛡️ Shield with eye

### Card Styling

```css
/* Inactive Card */
.agent-card-inactive {
  background: linear-gradient(135deg, #1F2937 0%, #111827 100%);
  border: 1px solid #374151;
  border-radius: 12px;
  padding: 24px;
  transition: all 0.3s ease;
}

.agent-card-inactive:hover {
  border-color: #6366F1;
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(99, 102, 241, 0.2);
}

/* Active Card */
.agent-card-active {
  background: linear-gradient(135deg, #064E3B 0%, #022C22 100%);
  border: 2px solid #10B981;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}
```

---

## 📱 Responsive Design

### Desktop (1920px+)
- 3 cards per row
- Full configuration modals
- Side-by-side analytics

### Tablet (768px - 1919px)
- 2 cards per row
- Stacked configuration
- Scrollable analytics

### Mobile (< 768px)
- 1 card per row (full width)
- Bottom sheet modals
- Swipeable cards

---

## 🔧 Interactive Features

### 1. **Activation Flow**

```
User clicks "Activate Agent"
  ↓
Show pricing confirmation modal
  ↓
User confirms
  ↓
Show loading state (3-5 seconds)
  ↓
Agent activates
  ↓
Show success toast: "Agent activated! Configuring..."
  ↓
Auto-open configuration modal
  ↓
User sets preferences
  ↓
Save & close
  ↓
Card updates to "Active" state
```

### 2. **Configuration Changes**

```
User clicks "Configure"
  ↓
Open modal with current settings
  ↓
User modifies parameters
  ↓
Click "Save Changes"
  ↓
Show loading spinner
  ↓
API call to update agent config
  ↓
Success toast: "Settings saved"
  ↓
Card metrics refresh
```

### 3. **Deactivation Flow**

```
User clicks "Deactivate"
  ↓
Show confirmation dialog:
"Are you sure? You'll lose access to [Agent Name] features."
  ↓
User confirms
  ↓
Agent deactivates
  ↓
Card reverts to "Inactive" state
  ↓
Toast: "Agent deactivated. Reactivate anytime."
```

---

## 📊 Analytics Dashboard (Modal/Page)

When user clicks "View Analytics" on an active agent:

```
┌─────────────────────────────────────────────────────┐
│  📊 Conversational BI Agent - Analytics              │
├─────────────────────────────────────────────────────┤
│                                                      │
│  Overview (Last 30 Days)                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │ 1,247    │  │ 2.8s     │  │ 94%      │          │
│  │ Queries  │  │ Avg Time │  │ Accuracy │          │
│  └──────────┘  └──────────┘  └──────────┘          │
│                                                      │
│  Usage Trend                                         │
│  [Line Chart: Queries per day]                      │
│                                                      │
│  Top Questions                                       │
│  1. "What were my sales yesterday?" (87 times)      │
│  2. "Show me best-selling items" (64 times)         │
│  3. "Compare this week to last week" (52 times)     │
│                                                      │
│  Performance by Time                                 │
│  [Heatmap: Response time by hour of day]            │
│                                                      │
│  [Export Report] [Close]                             │
└─────────────────────────────────────────────────────┘
```

---

## 🗄️ Data Model

### AgentConfig Table

```prisma
model AgentConfig {
  id          String   @id @default(cuid())
  tenantId    String
  agentType   AgentType // Enum: CBI, VOICE, SOP, INVENTORY, UPSELL, FRAUD
  isActive    Boolean  @default(false)
  activatedAt DateTime?
  
  // Configuration JSON (flexible per agent type)
  config      Json     @default("{}")
  
  // Usage tracking
  usageCount  Int      @default(0)
  lastUsedAt  DateTime?
  
  // Timestamps
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  tenant      Tenant   @relation(fields: [tenantId], references: [id])
  
  @@unique([tenantId, agentType])
  @@index([tenantId, isActive])
}

enum AgentType {
  CONVERSATIONAL_BI
  VOICE_ORDERING
  WORKFLOW_SOP
  PREDICTIVE_INVENTORY
  DYNAMIC_UPSELL
  ANOMALY_DETECTION
}

model AgentUsageLog {
  id          String   @id @default(cuid())
  tenantId    String
  agentType   AgentType
  action      String   // e.g., "query", "order_processed", "sop_generated"
  metadata    Json?    // Additional context
  createdAt   DateTime @default(now())
  
  @@index([tenantId, agentType, createdAt])
}
```

---

## 🛠️ Implementation Checklist

### Phase 1: UI Foundation (Week 1)
- [ ] Rename "Technologies" to "SyncPOS Agents" in sidebar
- [ ] Update route: `/technologies` → `/agents`
- [ ] Create new page layout with header section
- [ ] Implement 6 agent card components (inactive state)
- [ ] Add basic styling and responsive grid

### Phase 2: State Management (Week 2)
- [ ] Create Prisma schema for `AgentConfig` and `AgentUsageLog`
- [ ] Run migration
- [ ] Create API routes:
  - `GET /api/agents` - Fetch all agent configs for tenant
  - `POST /api/agents/[agentType]/activate` - Activate agent
  - `PATCH /api/agents/[agentType]/config` - Update config
  - `POST /api/agents/[agentType]/deactivate` - Deactivate agent
  - `GET /api/agents/[agentType]/analytics` - Fetch usage stats

### Phase 3: Interactive Features (Week 3)
- [ ] Implement activation flow
- [ ] Build configuration modals (6 variants)
- [ ] Add deactivation confirmation
- [ ] Implement real-time status updates
- [ ] Add loading states and error handling

### Phase 4: Analytics & Monitoring (Week 4)
- [ ] Create analytics dashboard component
- [ ] Implement usage tracking
- [ ] Add charts (Line, Bar, Heatmap)
- [ ] Build export functionality
- [ ] Add notification system for agent alerts

### Phase 5: Polish & Testing (Week 5)
- [ ] Add animations and transitions
- [ ] Implement toast notifications
- [ ] Mobile responsive testing
- [ ] Cross-browser testing
- [ ] Performance optimization
- [ ] Documentation for users

---

## 🎯 Success Metrics

### User Engagement
- **Activation Rate**: % of tenants who activate at least 1 agent
- **Target**: 60% within first month

### Feature Adoption
- **Multi-Agent Users**: % of tenants with 2+ agents active
- **Target**: 30% within 3 months

### Satisfaction
- **Configuration Completion**: % who complete agent setup
- **Target**: 85%+

### Business Impact
- **Upgrade Rate**: % of free users who upgrade to AI Pro
- **Target**: 25% conversion

---

## 📚 User Documentation

### Help Text for Each Agent

**Example: Conversational BI Agent**

```markdown
## What is the Conversational BI Agent?

Your personal data analyst that answers business questions in plain English.

### How it works:
1. Ask a question like "What were my top 5 products last week?"
2. The AI queries your POS data
3. Get instant, accurate answers with insights

### Example questions:
- "Compare weekend vs weekday sales"
- "Which items have the highest profit margin?"
- "Show me sales trends for the past 3 months"
- "Why did revenue drop on Tuesday?"

### Best practices:
✅ Be specific with time ranges
✅ Ask follow-up questions
✅ Request recommendations

❌ Don't ask about future predictions (use Predictive Inventory Agent)
❌ Don't ask about individual customer data (privacy)
```

---

## 🔐 Permissions & Access Control

### Role-Based Agent Access

| Agent | OWNER | MANAGER | STAFF |
|-------|-------|---------|-------|
| **Conversational BI** | ✅ Full | ✅ Limited (no financials) | ❌ |
| **Voice Ordering** | ✅ | ✅ | ✅ |
| **Workflow SOP** | ✅ Create/Edit | ✅ View/Complete | ✅ View/Complete |
| **Predictive Inventory** | ✅ | ✅ | ❌ |
| **Dynamic Upsell** | ✅ Configure | ✅ View only | ❌ |
| **Anomaly Detection** | ✅ | ✅ Alerts only | ❌ |

---

## 🚀 Launch Strategy

### Soft Launch (Week 1-2)
- Enable for 5 pilot tenants
- Gather feedback
- Fix critical bugs

### Beta Launch (Week 3-4)
- Enable for all AI Pro subscribers
- Monitor usage and performance
- Iterate on UX

### General Availability (Week 5+)
- Enable for all tenants
- Marketing campaign
- Onboarding webinars

---

## 📝 Next Steps

1. **Review & Approve** this design document
2. **Create Figma mockups** for visual design validation
3. **Technical spike**: Validate API integration patterns
4. **Start Phase 1**: Rename page and build card components

---

**Document Owner**: Product Team  
**Technical Lead**: [TBD]  
**Designer**: [TBD]  
**Target Launch**: Q1 2026

---

**End of Document**
