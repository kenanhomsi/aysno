import { StyleSheet } from 'react-native';
import { customersListStyles } from './customersList.styles';
import { customersModalStyles } from './customersModal.styles';

export const styles = StyleSheet.create({
  ...customersListStyles,
  ...customersModalStyles,
});
