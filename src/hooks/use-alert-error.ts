import { Alert } from 'react-native';

import { useFormat } from './use-settings';

export function useAlertError() {
  const { t } = useFormat();
  return (error: unknown) => {
    console.error(error);
    Alert.alert(t('errorTitle'), t('errorHint'));
  };
}
