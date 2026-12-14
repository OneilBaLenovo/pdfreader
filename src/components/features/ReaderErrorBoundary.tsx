import { Component,type ReactNode,type ErrorInfo } from 'react';
import { AlertCircle } from 'lucide-react';
interface Props { children:ReactNode; }
interface State { error:string|null; }
export default class ReaderErrorBoundary extends Component<Props,State>{state:State={error:null};static getDerivedStateFromError(error:Error){return {error:error.message};}componentDidCatch(error:Error,info:ErrorInfo){console.error('[Docura] Reader error',error.name,info.componentStack);}render(){return this.state.error?<div role="alert" className="surface p-8 m-5"><AlertCircle className="text-destructive mb-4"/><h2 className="text-xl font-semibold">نمایش این سند ممکن نشد</h2><p className="text-muted-foreground mt-3">{this.state.error}</p><p className="caption mt-3">به کتابخانه برگردید و فایل دیگری را امتحان کنید. فایل اصلی تغییری نکرده است.</p></div>:this.props.children;}}
