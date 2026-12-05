import EditorialText from '@/components/ui/EditorialText';
import HairlineSegmentedBar from '@/components/ui/HairlineSegmentedBar';
import { POST_TYPES } from '@/constants/platforms';
import { spacing } from '@/theme/tokens';
import type { PostType } from '@/types/global.types';
import { View } from 'react-native';

interface PostTypeSelectorProps {
  selected: PostType;
  onSelect: (type: PostType) => void;
}

export default function PostTypeSelector({
  selected,
  onSelect,
}: PostTypeSelectorProps) {
  return (
    <View style={{ marginBottom: spacing.base }}>
      <EditorialText variant="label" style={{ marginBottom: spacing.sm }}>
        Format
      </EditorialText>
      <HairlineSegmentedBar<PostType>
        value={selected}
        onChange={onSelect}
        options={POST_TYPES.map((type) => ({
          value: type.id,
          label: type.shortLabel,
        }))}
      />
    </View>
  );
}
