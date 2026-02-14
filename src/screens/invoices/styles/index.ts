import { StyleSheet } from 'react-native';
import { invoicesListStyles } from './invoicesList.styles';
import { invoicesCardStyles } from './invoicesCard.styles';

export const styles = StyleSheet.create({
  ...invoicesListStyles,
  ...invoicesCardStyles,
});
