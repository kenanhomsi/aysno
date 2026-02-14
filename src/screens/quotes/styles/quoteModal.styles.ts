import { StyleSheet, Platform } from 'react-native';

export const quoteModalStyles = {
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    ...Platform.select({
      web: {
        backdropFilter: 'blur(8px)',
      },
    }),
  },
  modalCard: {
    width: 360,
    maxWidth: '90%' as const,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.4,
        shadowRadius: 30,
      },
      android: {
        elevation: 25,
      },
      web: {
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
      },
    }),
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    marginBottom: 20,
    letterSpacing: -0.3,
  },
  modalField: {
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    marginBottom: 8,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  modalInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  dateButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  modalHint: {
    fontSize: 11,
    marginTop: 6,
    fontStyle: 'italic' as const,
    opacity: 0.7,
  },
  dropdownButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingRight: 12,
  },
  dropdownText: {
    flex: 1,
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row' as const,
    justifyContent: 'flex-end' as const,
    marginTop: 20,
    gap: 10,
  },
  modalButton: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 80,
    alignItems: 'center' as const,
  },
  modalButtonSecondary: {
    borderWidth: 1,
  },
  modalButtonSecondaryText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  modalButtonPrimary: {
    backgroundColor: '#4f46e5',
  },
  modalButtonPrimaryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600' as const,
  },
  modalButtonTertiary: {
    borderWidth: 1,
  },
  modalButtonTertiaryText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
};
