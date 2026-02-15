
export type SecurityRuleContext = {
    path: string;
    operation: 'get' | 'list' | 'create' | 'update' | 'delete' | 'write';
    requestResourceData?: any;
  };
  
  export class FirestorePermissionError extends Error {
    public readonly context: SecurityRuleContext;
    public readonly publicMessage: string;
  
    constructor(context: SecurityRuleContext) {
      const publicMessage = `Firestore permission denied for ${context.operation} on ${context.path}`;
      
      const details = {
        message: publicMessage,
        context
      }
      
      super(JSON.stringify(details, null, 2));
      this.name = 'FirestorePermissionError';
      this.context = context;
      this.publicMessage = publicMessage;
  
      // This is to make the error readable in the browser console
      Object.setPrototypeOf(this, FirestorePermissionError.prototype);
    }
  }
  
