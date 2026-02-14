export const quoteItemsStyles = {
  itemsModalCard: {
    width: 400,
    maxWidth: '95%' as const,
    maxHeight: '90%' as const,
  },
  itemsModalHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(107, 114, 128, 0.2)',
  },
  itemsList: {
    maxHeight: 320,
    marginBottom: 20,
  },
  itemCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    justifyContent: 'space-between' as const,
  },
  itemCardContent: {
    flex: 1,
    marginRight: 12,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  itemMeta: {
    fontSize: 12,
    marginTop: 4,
    opacity: 0.8,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '700' as const,
    marginTop: 6,
  },
  deleteItemButton: {
    padding: 10,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  itemForm: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(107, 114, 128, 0.2)',
    paddingTop: 20,
  },
};
