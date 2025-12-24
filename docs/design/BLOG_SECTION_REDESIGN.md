# Blog Section Redesign Plan

## Current Issues
1. **Full-width stretch**: 3-column grid takes entire page width, no visual break
2. **No section separator**: Missing "pitch breaker" to distinguish from other sections
3. **Static design**: No animation or interactivity
4. **Space inefficient**: Each card shows full excerpt, taking too much vertical space

---

## Proposed Design: Featured + Carousel Layout

### Concept
A **Featured Post Hero** on the left (60% width) + **Vertical Carousel Stack** on the right (40% width) with auto-sliding animation.

```
┌─────────────────────────────────────────────────────────────────┐
│  ✦ LATEST INSIGHTS                          [View All →]       │
├──────────────────────────────────┬──────────────────────────────┤
│                                  │  ┌────────────────────────┐  │
│      FEATURED POST               │  │  Post 2 (active)       │  │
│      Large Image                 │  │  Title + Category      │  │
│      + Title                     │  └────────────────────────┘  │
│      + Excerpt                   │  ┌────────────────────────┐  │
│      + CTA Button                │  │  Post 3 (faded)        │  │
│                                  │  └────────────────────────┘  │
│                                  │  ┌────────────────────────┐  │
│                                  │  │  Post 4 (faded)        │  │
│                                  │  └────────────────────────┘  │
│                                  │        • • • (dots)         │
└──────────────────────────────────┴──────────────────────────────┘
```

### Alternative: Horizontal Auto-Scroll Marquee
```
┌─────────────────────────────────────────────────────────────────┐
│  ✦ LATEST INSIGHTS                                              │
├─────────────────────────────────────────────────────────────────┤
│  ←  [Card 1] [Card 2] [Card 3] [Card 4] [Card 5] ...  →        │
│      (auto-scrolling horizontally, pause on hover)              │
└─────────────────────────────────────────────────────────────────┘
```

---

## Implementation Plan

### Phase 1: Section Separator (Pitch Breaker)
- Add decorative divider before the blog section
- Options: gradient line, wave SVG, or glass morphism break

### Phase 2: Layout Restructure
Choose one of:
- **Option A**: Featured + Carousel (recommended)
- **Option B**: Auto-scroll Marquee
- **Option C**: Stacked Cards with Parallax

### Phase 3: Animation
- Framer Motion for entrance animations
- Auto-slide carousel (5s interval)
- Hover interactions (scale, glow)

### Phase 4: Responsive
- Mobile: Stack vertically, swipe carousel
- Tablet: 50/50 split or full-width carousel

---

## Design Tokens

### Section Separator
```css
/* Gradient line */
.section-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(59,130,246,0.5), transparent);
  margin: 4rem 0;
}

/* Or wave pattern */
.wave-divider {
  background-image: url("data:image/svg+xml,...");
}
```

### Featured Card
```css
.featured-card {
  aspect-ratio: 16/10;
  border-radius: 1.5rem;
  position: relative;
  overflow: hidden;
}
.featured-card::after {
  /* Gradient overlay for text readability */
  background: linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 60%);
}
```

### Carousel Stack
```css
.carousel-item {
  opacity: 0.5;
  transform: scale(0.95);
  transition: all 0.3s ease;
}
.carousel-item.active {
  opacity: 1;
  transform: scale(1);
  border-left: 3px solid #3b82f6;
}
```

---

## Files to Modify

1. `components/landing-page/latest-insights.tsx` - Complete redesign
2. `components/ui/section-divider.tsx` - New component (optional)
3. `app/globals.css` - Add animation keyframes if needed

---

## Recommended: Option A Implementation

### Featured + Carousel Benefits:
- ✅ Highlights newest content prominently
- ✅ Saves vertical space with stacked sidebar
- ✅ Animation keeps section dynamic
- ✅ Clear visual hierarchy
- ✅ Mobile-friendly with swipe

### Estimated Time: 45-60 minutes

---

## User Decision Required

Which design direction do you prefer?

1. **Featured + Carousel** (left hero + right vertical stack)
2. **Auto-Scroll Marquee** (horizontal infinite scroll)
3. **Stacked Cards with Hover Expand** (compact vertical list)
4. **Something else** (please describe)
