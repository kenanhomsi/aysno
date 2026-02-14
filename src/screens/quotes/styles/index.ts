import { StyleSheet } from 'react-native';
import { quotesListStyles } from './quotesList.styles';
import { quoteModalStyles } from './quoteModal.styles';
import { quoteItemsStyles } from './quoteItems.styles';
import { pickerStyles } from '../../../styles/picker.styles';

export const styles = StyleSheet.create({
  ...quotesListStyles,
  ...quoteModalStyles,
  ...quoteItemsStyles,
  ...pickerStyles,
});
