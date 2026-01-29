// ==========================================
// DESIGN SYSTEM - Shared styles and constants
// ==========================================

import { Platform, StyleSheet, ViewStyle, TextStyle } from 'react-native';

// ==========================================
// COLOR PALETTE
// ==========================================
export const ACCENT = {
  // Primary
  teal: '#14b8a6',
  tealDark: '#0d9488',
  tealLight: '#5eead4',
  
  // Secondary
  violet: '#8b5cf6',
  violetDark: '#7c3aed',
  
  // Semantic
  emerald: '#10b981',
  emeraldDark: '#059669',
  sky: '#0ea5e9',
  skyDark: '#0284c7',
  amber: '#f59e0b',
  amberDark: '#d97706',
  rose: '#f43f5e',
  roseDark: '#e11d48',
  slate: '#64748b',
  slateDark: '#475569',
  
  // Gradients
  gradientTeal: ['#14b8a6', '#0d9488'] as const,
  gradientViolet: ['#8b5cf6', '#7c3aed'] as const,
  gradientEmerald: ['#10b981', '#059669'] as const,
  gradientSky: ['#0ea5e9', '#0284c7'] as const,
  gradientAmber: ['#f59e0b', '#d97706'] as const,
  gradientRose: ['#f43f5e', '#e11d48'] as const,
  gradientSlate: ['#64748b', '#475569'] as const,
};

// ==========================================
// SCREEN ICON CONFIGS
// ==========================================
export const SCREEN_ICONS = {
  companies: { icon: 'business', gradient: ACCENT.gradientTeal },
  contacts: { icon: 'people', gradient: ACCENT.gradientViolet },
  products: { icon: 'cube', gradient: ACCENT.gradientEmerald },
  quotes: { icon: 'document-text', gradient: ACCENT.gradientTeal },
  activities: { icon: 'pulse', gradient: ACCENT.gradientAmber },
  dashboard: { icon: 'grid', gradient: ACCENT.gradientTeal },
  profile: { icon: 'person', gradient: ACCENT.gradientViolet },
  settings: { icon: 'settings', gradient: ACCENT.gradientSlate },
  admin: { icon: 'shield-checkmark', gradient: ACCENT.gradientRose },
  users: { icon: 'people-circle', gradient: ACCENT.gradientSky },
  audit: { icon: 'document-text', gradient: ACCENT.gradientAmber },
  notifications: { icon: 'notifications', gradient: ACCENT.gradientAmber },
} as const;

// ==========================================
// SHARED STYLES
// ==========================================
export const sharedStyles = StyleSheet.create({
  // ========== HEADER ==========
  header: {
    marginBottom: 10,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconWrapper: {
    position: 'relative',
  },
  headerIconGradient: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  headerIconGlow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: -4,
    borderRadius: 12,
    opacity: 0.25,
    zIndex: -1,
  },
  headerTitleContainer: {
    gap: 1,
  },
  headerSubtitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  onlineDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  } as TextStyle,
  count: {
    fontSize: 12,
    fontWeight: '500',
  } as TextStyle,

  // ========== FILTER BUTTON ==========
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  } as ViewStyle,
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  } as ViewStyle,
  filterBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  } as TextStyle,

  // ========== ADD BUTTON ==========
  addButton: {
    borderRadius: 12,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#14b8a6',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  } as ViewStyle,
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 14,
    paddingVertical: 10,
  } as ViewStyle,
  addButtonIcon: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  addButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  } as TextStyle,

  // ========== LIST ==========
  listContent: {
    paddingBottom: 24,
    gap: 10,
  } as ViewStyle,
  emptyScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  } as ViewStyle,

  // ========== CARDS ==========
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingLeft: 0,
    paddingRight: 16,
    paddingVertical: 14,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
    }),
  } as ViewStyle,
  cardAccent: {
    width: 4,
    height: '70%',
    borderRadius: 2,
    marginRight: 12,
    marginLeft: 4,
  } as ViewStyle,

  // ========== MOBILE CARD ==========
  mobileCard: {
    flexDirection: 'column',
    padding: 0,
    borderRadius: 16,
    overflow: 'hidden',
  } as ViewStyle,
  mobileCardAccent: {
    height: 3,
    width: '100%',
  } as ViewStyle,
  mobileCardContent: {
    padding: 14,
    gap: 12,
  } as ViewStyle,
  mobileCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  } as ViewStyle,
  mobileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  mobileAvatarText: {
    fontSize: 18,
    fontWeight: '800',
  } as TextStyle,
  mobileInfo: {
    flex: 1,
    gap: 3,
  } as ViewStyle,
  mobileName: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  } as TextStyle,
  mobileSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  } as TextStyle,
  mobileAmountCol: {
    alignItems: 'flex-end',
    gap: 6,
  } as ViewStyle,
  mobileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  } as ViewStyle,
  mobileMetaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  } as ViewStyle,
  mobileMetaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    opacity: 0.4,
  } as ViewStyle,
  mobileMetaText: {
    fontSize: 12,
    fontWeight: '500',
  } as TextStyle,
  mobileActions: {
    flexDirection: 'row',
    gap: 8,
  } as ViewStyle,
  mobileBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  } as ViewStyle,
  mobileBtnText: {
    fontSize: 13,
    fontWeight: '600',
  } as TextStyle,

  // ========== TYPOGRAPHY ==========
  name: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  } as TextStyle,
  meta: {
    fontSize: 12,
    marginTop: 2,
  } as TextStyle,
  dateText: {
    fontSize: 13,
    fontWeight: '500',
  } as TextStyle,
  amountText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.5,
  } as TextStyle,

  // ========== STATUS BADGE ==========
  statusBadgeWrapper: {
    alignSelf: 'flex-start',
  } as ViewStyle,
  statusBadgeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 16,
  } as ViewStyle,
  statusBadgeGradientSmall: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    gap: 3,
  } as ViewStyle,
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  } as TextStyle,
  statusBadgeTextSmall: {
    fontSize: 9,
  } as TextStyle,

  // ========== EMPTY STATE ==========
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  } as ViewStyle,
  emptyStateCard: {
    width: '100%',
    maxWidth: 360,
    padding: 32,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
  } as ViewStyle,
  emptyDecoration: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  } as ViewStyle,
  emptyDecoCircle1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -60,
    right: -60,
  } as ViewStyle,
  emptyDecoCircle2: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    bottom: -40,
    left: -40,
  } as ViewStyle,
  emptyIconWrapper: {
    position: 'relative',
    marginBottom: 24,
  } as ViewStyle,
  emptyIconGradient: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  emptyIconRing: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderRadius: 32,
    borderWidth: 2,
    borderStyle: 'dashed',
  } as ViewStyle,
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.3,
  } as TextStyle,
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  } as TextStyle,
  emptyStateButton: {
    borderRadius: 14,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#14b8a6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  } as ViewStyle,
  emptyStateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
  } as ViewStyle,
  emptyStateButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  } as TextStyle,
  emptyHints: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 24,
  } as ViewStyle,
  emptyHintItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  } as ViewStyle,
  emptyHintText: {
    fontSize: 12,
    fontWeight: '500',
  } as TextStyle,

  // ========== SKELETON ==========
  skeletonContainer: {
    paddingHorizontal: 20,
    gap: 12,
  } as ViewStyle,
  skeletonCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  } as ViewStyle,
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  } as ViewStyle,
  skeletonAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
  } as ViewStyle,
  skeletonContent: {
    flex: 1,
    gap: 8,
  } as ViewStyle,
  skeletonLine: {
    height: 12,
    borderRadius: 6,
  } as ViewStyle,
  skeletonBadge: {
    width: 60,
    height: 24,
    borderRadius: 12,
  } as ViewStyle,

  // ========== FOOTER ==========
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  } as ViewStyle,

  // ========== TABLE HEADER (Desktop) ==========
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 8,
    borderRadius: 12,
  } as ViewStyle,
  colHeader: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  } as TextStyle,

  // ========== MODAL ==========
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  } as ViewStyle,
  modalCard: {
    width: '90%',
    maxWidth: 400,
    maxHeight: '85%',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
  } as ViewStyle,
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  } as ViewStyle,
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  } as TextStyle,
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  modalScrollView: {
    maxHeight: 400,
  } as ViewStyle,
  modalField: {
    marginBottom: 16,
  } as ViewStyle,
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  } as TextStyle,
  modalInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  } as TextStyle,
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20,
    gap: 10,
  } as ViewStyle,
  modalButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  } as ViewStyle,
  modalButtonSecondary: {
    borderWidth: 1,
  } as ViewStyle,
  modalButtonSecondaryText: {
    fontSize: 14,
    fontWeight: '600',
  } as TextStyle,
  modalButtonPrimary: {} as ViewStyle,
  modalButtonPrimaryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  } as TextStyle,

  // ========== PICKER ==========
  pickerBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  } as ViewStyle,
  pickerContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '70%',
  } as ViewStyle,
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  } as ViewStyle,
  pickerTitle: {
    fontSize: 18,
    fontWeight: '700',
  } as TextStyle,
  pickerList: {
    maxHeight: 400,
  } as ViewStyle,
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  } as ViewStyle,
  pickerItemText: {
    fontSize: 15,
    fontWeight: '500',
  } as TextStyle,
  pickerEmpty: {
    padding: 40,
    alignItems: 'center',
  } as ViewStyle,
  pickerEmptyText: {
    fontSize: 14,
  } as TextStyle,
});

// ==========================================
// HELPER FUNCTIONS
// ==========================================
export const getInitial = (name: string): string => {
  return (name?.charAt(0) || '?').toUpperCase();
};

export const getGradientForIndex = (index: number): readonly [string, string] => {
  const gradients = [
    ACCENT.gradientTeal,
    ACCENT.gradientViolet,
    ACCENT.gradientEmerald,
    ACCENT.gradientSky,
    ACCENT.gradientAmber,
  ];
  return gradients[index % gradients.length];
};
