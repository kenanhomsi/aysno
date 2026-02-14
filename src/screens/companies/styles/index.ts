import { StyleSheet } from 'react-native';
import { companiesListStyles } from './companiesList.styles';
import { companiesModalStyles } from './companiesModal.styles';

export const styles = StyleSheet.create({
  ...companiesListStyles,
  ...companiesModalStyles,
});
