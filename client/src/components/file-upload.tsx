import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Upload, File, CheckCircle, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface UploadResult {
  imported: number;
  failed: number;
  errors: string[];
  parseErrors: string[];
}

export function FileUpload() {
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (file: File): Promise<UploadResult> => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await apiRequest('POST', '/api/contacts/import', formData);
      return await response.json();
    },
    onSuccess: (result) => {
      // Invalidate contacts query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/contacts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      
      if (result.imported > 0) {
        toast({
          title: "Importação concluída!",
          description: `${result.imported} contatos importados com sucesso.`,
        });
      }
      
      if (result.failed > 0 || result.parseErrors.length > 0) {
        toast({
          title: "Atenção",
          description: `${result.failed} contatos falharam. Verifique os erros abaixo.`,
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Erro na importação",
        description: error instanceof Error ? error.message : "Falha ao importar contatos",
        variant: "destructive",
      });
    },
  });

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const handleFileUpload = (file: File) => {
    // Validate file type
    const allowedTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv'
    ];
    
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const isValidType = allowedTypes.includes(file.type) || 
                       ['csv', 'xlsx', 'xls'].includes(fileExtension || '');
    
    if (!isValidType) {
      toast({
        title: "Formato não suportado",
        description: "Por favor, envie arquivos .csv, .xlsx ou .xls",
        variant: "destructive",
      });
      return;
    }
    
    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "Arquivo muito grande",
        description: "O arquivo deve ter no máximo 10MB",
        variant: "destructive",
      });
      return;
    }
    
    uploadMutation.mutate(file);
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const result = uploadMutation.data;
  const isUploading = uploadMutation.isPending;

  return (
    <div className="space-y-4" data-testid="file-upload">
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          dragActive 
            ? "border-primary bg-primary/5" 
            : "border-gray-300 hover:border-primary"
        } ${isUploading ? "pointer-events-none opacity-50" : "cursor-pointer"}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        data-testid="upload-zone"
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".csv,.xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          onChange={handleChange}
          data-testid="file-input"
        />
        
        {isUploading ? (
          <div className="space-y-4">
            <Upload className="w-8 h-8 text-primary mx-auto animate-pulse" />
            <p className="text-gray-600">Processando arquivo...</p>
            <Progress value={uploadProgress} className="max-w-xs mx-auto" />
          </div>
        ) : (
          <>
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-2">Arraste arquivos aqui ou</p>
            <Button 
              type="button" 
              className="bg-primary text-white hover:bg-primary/90"
              data-testid="button-select-file"
            >
              Selecionar Arquivo
            </Button>
            <p className="text-xs text-gray-500 mt-2">
              Formatos suportados: .xlsx, .csv (máx. 10MB)
            </p>
          </>
        )}
      </div>
      
      {/* Upload Result */}
      {result && (
        <div className="space-y-3" data-testid="upload-result">
          {result.imported > 0 && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription className="text-success">
                <strong>{result.imported}</strong> contatos importados com sucesso!
              </AlertDescription>
            </Alert>
          )}
          
          {(result.failed > 0 || result.parseErrors.length > 0) && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  {result.failed > 0 && (
                    <p><strong>{result.failed}</strong> contatos falharam na importação.</p>
                  )}
                  
                  {result.parseErrors.length > 0 && (
                    <div>
                      <p className="font-medium mb-1">Erros encontrados:</p>
                      <ul className="text-sm space-y-1 max-h-32 overflow-y-auto">
                        {result.parseErrors.slice(0, 10).map((error, index) => (
                          <li key={index} className="text-xs">• {error}</li>
                        ))}
                        {result.parseErrors.length > 10 && (
                          <li className="text-xs font-medium">
                            ... e mais {result.parseErrors.length - 10} erros
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                  
                  {result.errors.length > 0 && (
                    <div>
                      <p className="font-medium mb-1">Erros de sistema:</p>
                      <ul className="text-sm space-y-1">
                        {result.errors.map((error, index) => (
                          <li key={index} className="text-xs">• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}
    </div>
  );
}
