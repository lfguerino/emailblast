import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { EmailComposer } from "@/components/email-composer";
import { useToast } from "@/hooks/use-toast";
import { 
  Reply, 
  Mail, 
  Send, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  X,
  Building2,
  User
} from "lucide-react";
import type { ContactWithMessages, Message } from "@shared/schema";

interface ConversationThreadProps {
  contact: ContactWithMessages;
  onClose: () => void;
}

export function ConversationThread({ contact, onClose }: ConversationThreadProps) {
  const [showComposer, setShowComposer] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: messages, isLoading } = useQuery<Message[]>({
    queryKey: ["/api/conversations", contact.id],
  });

  // Sort messages by creation date
  const sortedMessages = messages?.sort((a, b) => 
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  ) || [];

  const getMessageStatusIcon = (message: Message) => {
    if (message.direction === 'received') {
      return <Mail className="w-4 h-4 text-info" />;
    } else {
      switch (message.status) {
        case 'sent':
          return <CheckCircle2 className="w-4 h-4 text-success" />;
        case 'failed':
          return <AlertCircle className="w-4 h-4 text-error" />;
        default:
          return <Clock className="w-4 h-4 text-gray-400" />;
      }
    }
  };

  const getMessageTime = (date: string) => {
    const messageDate = new Date(date);
    const now = new Date();
    const diffInHours = (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return messageDate.toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else {
      return messageDate.toLocaleDateString('pt-BR', { 
        day: '2-digit', 
        month: '2-digit',
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-white shadow-sm h-full">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                  <div className="h-16 bg-gray-300 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-white shadow-sm h-full flex flex-col" data-testid="conversation-thread">
        <CardHeader className="border-b border-gray-200 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                {contact.contactName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900" data-testid="contact-name">
                  {contact.contactName}
                </h3>
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <div className="flex items-center space-x-1">
                    <Building2 className="w-4 h-4" />
                    <span>{contact.companyName}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Mail className="w-4 h-4" />
                    <span>{contact.email}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                onClick={() => setShowComposer(true)}
                className="bg-primary text-white hover:bg-primary/90"
                data-testid="button-reply"
              >
                <Reply className="w-4 h-4 mr-2" />
                Responder
              </Button>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={onClose}
                data-testid="button-close-thread"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="flex-1 p-0">
          <ScrollArea className="h-full p-6">
            {sortedMessages.length > 0 ? (
              <div className="space-y-6">
                {sortedMessages.map((message) => (
                  <div 
                    key={message.id} 
                    className={`flex ${message.direction === 'sent' ? 'justify-end' : 'justify-start'}`}
                    data-testid={`message-${message.id}`}
                  >
                    <div className={`max-w-2xl ${message.direction === 'sent' ? 'order-2' : 'order-1'}`}>
                      <div className={`rounded-lg p-4 ${
                        message.direction === 'sent' 
                          ? 'bg-primary text-white' 
                          : 'bg-gray-100 text-gray-900'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-sm">
                            {message.subject}
                          </h4>
                          <div className="flex items-center space-x-2">
                            {getMessageStatusIcon(message)}
                            <span className={`text-xs ${
                              message.direction === 'sent' ? 'text-blue-100' : 'text-gray-500'
                            }`}>
                              {getMessageTime(message.createdAt)}
                            </span>
                          </div>
                        </div>
                        
                        <div className={`text-sm ${
                          message.direction === 'sent' ? 'text-blue-50' : 'text-gray-700'
                        }`}>
                          {message.htmlContent ? (
                            <div 
                              dangerouslySetInnerHTML={{ __html: message.htmlContent }}
                              className="prose prose-sm max-w-none"
                            />
                          ) : (
                            <p className="whitespace-pre-wrap">
                              {message.textContent || 'Sem conteúdo disponível'}
                            </p>
                          )}
                        </div>
                        
                        <div className={`mt-2 text-xs ${
                          message.direction === 'sent' ? 'text-blue-100' : 'text-gray-500'
                        }`}>
                          {message.direction === 'sent' ? (
                            <div className="flex items-center space-x-1">
                              <Send className="w-3 h-3" />
                              <span>Enviado para {contact.email}</span>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1">
                              <User className="w-3 h-3" />
                              <span>Recebido de {contact.email}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Mail className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg">Nenhuma mensagem</p>
                <p className="text-sm">Esta conversa ainda não possui mensagens</p>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
      
      {/* Reply Composer */}
      {showComposer && (
        <EmailComposer 
          isOpen={showComposer}
          onClose={() => setShowComposer(false)}
          defaultRecipient={contact}
          replyToSubject={sortedMessages[sortedMessages.length - 1]?.subject}
        />
      )}
    </>
  );
}
