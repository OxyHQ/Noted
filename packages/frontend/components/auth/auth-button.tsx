import * as React from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

export interface AuthButtonProps extends ButtonProps {
  isLoading?: boolean;
  loadingText?: string;
  children?: React.ReactNode;
}

const AuthButton = React.forwardRef<React.ElementRef<typeof Button>, AuthButtonProps>(
  ({ style, isLoading, loadingText, children, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        style={[{ height: 48, alignSelf: 'stretch' }, style]}
        isLoading={isLoading}
        {...props}
      >
        {typeof children === 'string' ? (
          <Text className="text-base font-semibold text-primary-foreground">
            {isLoading && loadingText ? loadingText : children}
          </Text>
        ) : (
          children
        )}
      </Button>
    );
  },
);

AuthButton.displayName = 'AuthButton';

export { AuthButton };
