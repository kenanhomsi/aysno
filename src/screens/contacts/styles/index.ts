import { StyleSheet } from 'react-native';
import { contactsListStyles } from './contactsList.styles';
import { contactsModalStyles } from './contactsModal.styles';

export const styles = StyleSheet.create({
  ...contactsListStyles,
  ...contactsModalStyles,
});
