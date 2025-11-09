# DevStudio - Styling Guide

## Design System

### Color Palette

**Primary (Blue)**

- `primary-50` to `primary-900` - Main brand color
- Used for: Active states, primary buttons, links

**Success (Green)**

- `success-50`, `success-100`, `success-500`, `success-600`
- Used for: Success messages, positive indicators

**Warning (Yellow)**

- `warning-50`, `warning-100`, `warning-500`, `warning-600`
- Used for: Warnings, pending states

**Danger (Red)**

- `danger-50`, `danger-100`, `danger-500`, `danger-600`
- Used for: Errors, destructive actions

### Component Classes

#### Buttons

```tsx
// Primary action
className = "btn btn-primary";

// Secondary action
className = "btn btn-secondary";

// Success action
className = "btn btn-success";

// Danger/Delete action
className = "btn btn-danger";
```

#### Inputs

```tsx
className = "input"; // Base input style with focus ring
```

#### Cards

```tsx
className = "card"; // White card with border, shadow, and hover effect
```

#### Badges

```tsx
className = "badge badge-primary"; // Blue badge
className = "badge badge-success"; // Green badge
className = "badge badge-warning"; // Yellow badge
className = "badge badge-danger"; // Red badge
```

### Layout Guidelines

**Page Container**

```tsx
<div className="p-8 max-w-7xl mx-auto">
```

**Section Header**

```tsx
<div className="flex items-center gap-4 mb-8">
  <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-md">
    <Icon className="w-6 h-6 text-white" />
  </div>
  <div>
    <h1 className="text-3xl font-bold text-gray-900">Title</h1>
    <p className="text-sm text-gray-500 mt-1">Description</p>
  </div>
</div>
```

**Alert/Info Box**

```tsx
// Info
<div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-5 shadow-sm animate-slide-in">

// Success
<div className="bg-gradient-to-r from-success-50 to-success-100 border border-success-200 rounded-xl p-4 shadow-sm">

// Warning
<div className="bg-gradient-to-r from-warning-50 to-warning-100 border border-warning-200 rounded-xl p-5 shadow-sm">

// Error
<div className="bg-gradient-to-r from-danger-50 to-danger-100 border border-danger-200 rounded-xl p-5 shadow-sm">
```

### Animations

- `animate-fade-in` - Fade in on mount
- `animate-slide-in` - Slide in from top
- `animate-pulse-slow` - Slow pulsing effect
- `animate-spin` - Loading spinner

### Shadows

- `shadow-soft` - Subtle shadow (0 2px 8px)
- `shadow-medium` - Medium shadow (0 4px 12px)
- `shadow-strong` - Strong shadow (0 8px 24px)

### Best Practices

1. **Consistency**: Use component classes instead of inline styles
2. **Accessibility**: Always include proper ARIA labels and focus states
3. **Responsive**: Test on different screen sizes
4. **Performance**: Use CSS transitions for smooth animations
5. **Dark Mode**: Consider adding dark mode support in future

### Custom Scrollbar

All scrollable areas automatically get custom scrollbar styling:

- Slim 8px width
- Rounded corners
- Hover effect

### Icon Containers

For visual consistency, wrap icons in colored containers:

```tsx
<div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center shadow-sm">
  <Icon className="w-5 h-5 text-white" />
</div>
```

### Grid Layouts

**Two columns**

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
```

**Three columns**

```tsx
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
```

### Typography

- **Page Title**: `text-3xl font-bold text-gray-900`
- **Section Title**: `text-2xl font-bold text-gray-900`
- **Card Title**: `text-lg font-semibold text-gray-900`
- **Body Text**: `text-sm text-gray-700`
- **Secondary Text**: `text-xs text-gray-500`
