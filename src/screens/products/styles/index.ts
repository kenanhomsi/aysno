import { StyleSheet } from 'react-native';
import { productsListStyles } from './productsList.styles';
import { productsModalStyles } from './productsModal.styles';

export const styles = StyleSheet.create({
  ...productsListStyles,
  ...productsModalStyles,
});
