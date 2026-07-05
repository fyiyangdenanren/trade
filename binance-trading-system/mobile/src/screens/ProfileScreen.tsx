import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/authStore';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { formatTime } from '@/utils/format';

interface MenuItemProps {
  icon: string;
  label: string;
  onPress: () => void;
  showArrow?: boolean;
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  label,
  onPress,
  showArrow = true,
}) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.menuItemLeft}>
      <Text style={styles.menuIcon}>{icon}</Text>
      <Text style={styles.menuLabel}>{label}</Text>
    </View>
    {showArrow && <Text style={styles.menuArrow}>›</Text>}
  </TouchableOpacity>
);

const ProfileScreen: React.FC = () => {
  const { userInfo, logout, setApiCredentials, apiKey, secretKey } = useAuthStore();
  const [showApiModal, setShowApiModal] = useState(false);
  const [newApiKey, setNewApiKey] = useState('');
  const [newSecretKey, setNewSecretKey] = useState('');

  const handleLogout = useCallback(() => {
    Alert.alert('退出登录', '确认退出当前账号？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确认退出',
        style: 'destructive',
        onPress: () => {
          logout();
        },
      },
    ]);
  }, [logout]);

  const handleSaveApiKeys = useCallback(async () => {
    if (!newApiKey.trim() || !newSecretKey.trim()) {
      Alert.alert('提示', '请输入完整的API Key和Secret Key');
      return;
    }
    await setApiCredentials(newApiKey.trim(), newSecretKey.trim());
    setShowApiModal(false);
    Alert.alert('成功', 'API密钥已保存');
    setNewApiKey('');
    setNewSecretKey('');
  }, [newApiKey, newSecretKey, setApiCredentials]);

  const handleAbout = useCallback(() => {
    Alert.alert(
      '关于',
      'Binance Trading Mobile\n版本 1.0.0\n\n专业级加密货币交易平台',
      [{ text: '确定' }],
    );
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>我的</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* User Info Card */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {userInfo?.username?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{userInfo?.username || '--'}</Text>
            <Text style={styles.userEmail}>{userInfo?.email || '--'}</Text>
            {userInfo?.phone && (
              <Text style={styles.userPhone}>{userInfo.phone}</Text>
            )}
          </View>
        </View>

        {/* Status Info */}
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>账号状态</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>
                {userInfo?.status === 1 ? '正常' : '禁用'}
              </Text>
            </View>
          </View>
          {userInfo?.createdAt && (
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>注册时间</Text>
              <Text style={styles.statusValue}>
                {formatTime(Number(userInfo.createdAt), 'YYYY-MM-DD')}
              </Text>
            </View>
          )}
        </View>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>设置</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon="🔑"
              label="API密钥管理"
              onPress={() => setShowApiModal(true)}
            />
            <MenuItem
              icon="🛡️"
              label="安全设置"
              onPress={() =>
                Alert.alert('提示', '安全设置功能开发中')
              }
            />
            <MenuItem
              icon="🌐"
              label="语言设置"
              onPress={() =>
                Alert.alert('提示', '语言设置功能开发中')
              }
            />
            <MenuItem
              icon="🔔"
              label="通知设置"
              onPress={() =>
                Alert.alert('提示', '通知设置功能开发中')
              }
            />
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>其他</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon="ℹ️"
              label="关于"
              onPress={handleAbout}
            />
            <MenuItem
              icon="💬"
              label="帮助与反馈"
              onPress={() =>
                Alert.alert('提示', '帮助功能开发中')
              }
            />
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}>
          <Text style={styles.logoutText}>退出登录</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* API Key Modal */}
      <Modal
        visible={showApiModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowApiModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>API密钥管理</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>API Key</Text>
              <TextInput
                style={styles.modalInput}
                value={newApiKey}
                onChangeText={setNewApiKey}
                placeholder={apiKey ? '已设置 (点击修改)' : '请输入API Key'}
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Secret Key</Text>
              <TextInput
                style={styles.modalInput}
                value={newSecretKey}
                onChangeText={setNewSecretKey}
                placeholder={secretKey ? '已设置 (点击修改)' : '请输入Secret Key'}
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
                secureTextEntry
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowApiModal(false)}>
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={handleSaveApiKeys}>
                <Text style={styles.modalSaveText}>保存</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.xxl * 2,
  },
  userCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 12,
    padding: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.yellow,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  avatarText: {
    color: colors.bgPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  userEmail: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: 2,
  },
  userPhone: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  statusCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  statusLabel: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  statusBadge: {
    backgroundColor: `${colors.green}20`,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '600',
  },
  statusValue: {
    color: colors.textPrimary,
    fontSize: 13,
  },
  menuSection: {
    marginBottom: spacing.md,
  },
  menuSectionTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
    textTransform: 'uppercase',
  },
  menuCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIcon: {
    fontSize: 18,
    marginRight: spacing.md,
  },
  menuLabel: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  menuArrow: {
    color: colors.textSecondary,
    fontSize: 22,
    fontWeight: '300',
  },
  logoutButton: {
    backgroundColor: `${colors.red}15`,
    borderRadius: 12,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.red,
    marginTop: spacing.md,
  },
  logoutText: {
    color: colors.red,
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  modalContent: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 16,
    padding: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: spacing.sm,
    fontWeight: '500',
  },
  modalInput: {
    backgroundColor: colors.bgTertiary,
    borderRadius: 8,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
    fontFamily: 'monospace',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  modalCancelText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
  modalSaveButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: colors.yellow,
    marginLeft: spacing.sm,
  },
  modalSaveText: {
    color: colors.bgPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});

export default ProfileScreen;